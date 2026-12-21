// Spec of Repository: the release run against a real bare origin, with a recording gh and an npm stub that must stay unused.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { Failed, Invalid } from "../script/semver/errors.js";
import { Repository } from "../script/semver/repository.js";
import { Fixture, fragment, packageJson, packageLock } from "./semver_fixture.js";

let fixture;
afterEach(() => fixture?.cleanup());

const start = (options, tools) => {
  fixture = Fixture.create(options);
  fixture.installFakeTools(tools);
  return fixture;
};
const clock = () => new Date("2026-02-03T10:00:00Z");
const repository = () => {
  const runner = fixture.runner();
  return { runner, repo: new Repository({ root: fixture.work, runner, clock }) };
};
const pushes = (runner) => runner.calls.filter((command) => command.includes("--atomic")).length;

// A release commit on origin's main, as a past run would have made it.
function releaseCommit(version, message = `Release ${version}`) {
  const current = fixture.read("CHANGELOG.md");
  const at = current.search(/^## \d/m);
  const section = `## ${version} - 2026-02-01\n\n### Added\n\n- ${version} text.\n\n`;
  const files = { "package.json": packageJson(version), "package-lock.json": packageLock(version), "CHANGELOG.md": current.slice(0, at) + section + current.slice(at) };
  fixture.land(message, files);
}
const fragmentFile = (name, level, body) => ({ [`changelog.d/${name}.md`]: fragment(level, body) });

test("a minor merge releases the next minor and deletes the fragment", () => {
  start();
  fixture.land("Merge a pull request", fragmentFile("add-thing", "minor", "### Added\n\n- A thing."));
  const { repo } = repository();

  const released = repo.publish();

  assert.equal(String(released), "1.1.0");
  assert.equal(fixture.originLog()[0], "Release 1.1.0");
  const lock = JSON.parse(fixture.originFile("package-lock.json"));
  assert.deepEqual([JSON.parse(fixture.originFile("package.json")).version, lock.version, lock.packages[""].version], ["1.1.0", "1.1.0", "1.1.0"]);
  assert.match(fixture.originFile("CHANGELOG.md"), /## 1\.1\.0 - 2026-02-03\n\n### Added\n\n- A thing\.\n\n## 1\.0\.0/);
  assert.ok(!fixture.originFiles().includes("changelog.d/add-thing.md"));
  assert.equal(fixture.gitIn(fixture.origin, "rev-parse", "1.1.0^{commit}").trim(), fixture.gitIn(fixture.origin, "rev-parse", "main").trim());
  assert.deepEqual(fixture.releaseCalls.map((call) => call.tag), ["1.1.0"]);
  assert.match(fixture.releaseCalls[0].notes, /^## 1\.1\.0 - 2026-02-03\n\n### Added\n\n- A thing\.$/);
  assert.deepEqual(fixture.releaseCalls[0].args.slice(0, 3), ["release", "create", "1.1.0"]);
});

test("a merge without a fragment releases a patch", () => {
  start();
  fixture.land("Merge a pull request without a fragment", { "notes.txt": "x" });
  const { repo } = repository();

  assert.equal(String(repo.publish()), "1.0.1");
  assert.match(fixture.originFile("CHANGELOG.md"), /## 1\.0\.1 - 2026-02-03\n\n## 1\.0\.0/);
  assert.equal(fixture.releaseCalls[0].notes, "## 1.0.1 - 2026-02-03");
});

test("a release commit tip releases nothing", () => {
  start();
  releaseCommit("1.1.0");
  fixture.git("tag", "1.1.0");
  fixture.git("push", "-q", "origin", "1.1.0");
  fixture.releases.push("1.1.0");
  const { repo } = repository();

  assert.equal(repo.publish(), undefined);
  assert.deepEqual(fixture.releaseCalls, []);
  assert.equal(fixture.originLog()[0], "Release 1.1.0");
});

test("an annotated tag on the right commit is accepted", () => {
  start();
  releaseCommit("1.1.0");
  fixture.git("tag", "-a", "-m", "Annotated", "1.1.0");
  fixture.git("push", "-q", "origin", "1.1.0");
  const { repo } = repository();

  assert.equal(repo.publish(), undefined);
  assert.deepEqual(fixture.releaseCalls.map((call) => call.tag), ["1.1.0"]);
});

test("the release runs no npm command", () => {
  start();
  fixture.land("A merge", fragmentFile("add", "minor", "### Added\n\n- A."));
  const { runner, repo } = repository();

  assert.equal(String(repo.publish()), "1.1.0");
  assert.equal(fixture.fakeLog("npm.log"), "");
  assert.ok(!runner.calls.some((command) => command[0] === "npm"));
});

test("an annotated 0.1.0 tag and release without a release commit release 0.1.1", () => {
  start({ version: "0.1.0" });
  fixture.git("tag", "-a", "-m", "Hand-made", "0.1.0");
  fixture.git("push", "-q", "origin", "0.1.0");
  fixture.releases.push("0.1.0");
  fixture.land("The change", fragmentFile("rollout", "patch", "### Changed\n\n- Releases."));
  const { repo } = repository();

  assert.equal(String(repo.publish()), "0.1.1");
  assert.deepEqual(fixture.releaseCalls.map((call) => call.tag), ["0.1.1"]);
  assert.deepEqual(fixture.originTags(), ["0.1.0", "0.1.1"]);
  assert.match(fixture.originFile("CHANGELOG.md"), /## 0\.1\.1 - 2026-02-03\n\n### Changed\n\n- Releases\.\n\n## 0\.1\.0/);
});

test("a missing release is repaired before the next release", () => {
  start();
  releaseCommit("1.1.0");
  fixture.land("A later merge", { "notes.txt": "x" });
  const { repo } = repository();

  assert.equal(String(repo.publish()), "1.1.1");
  assert.deepEqual(fixture.releaseCalls.map((call) => call.tag), ["1.1.0", "1.1.1"]);
  assert.deepEqual(fixture.originTags(), ["1.1.0", "1.1.1"]);
  assert.equal(fixture.gitIn(fixture.origin, "log", "-1", "--format=%s", "1.1.0").trim(), "Release 1.1.0");
});

test("reconcile repairs every release commit after the last published one", () => {
  start();
  for (const version of ["1.1.0", "1.1.1", "1.1.2", "1.1.3"]) releaseCommit(version);
  fixture.releases.push("1.1.1");
  const { repo } = repository();

  repo.reconcile();

  assert.deepEqual(fixture.releaseCalls.map((call) => call.tag), ["1.1.2", "1.1.3"]);
  assert.deepEqual(fixture.originTags(), ["1.1.2", "1.1.3"]);
});

test("a tag on another commit stops the release", () => {
  start();
  fixture.git("tag", "1.1.0");
  fixture.git("push", "-q", "origin", "1.1.0");
  releaseCommit("1.1.0");
  const before = fixture.originLog();
  const { repo } = repository();

  assert.throws(() => repo.publish(), (error) => error instanceof Failed && /tag 1\.1\.0 points at/.test(error.message));
  assert.deepEqual(fixture.originLog(), before);
  assert.deepEqual(fixture.releaseCalls, []);
});

test("a rejected push is retried with the new main", () => {
  start();
  fixture.land("A merge", { "notes.txt": "x" });
  const { runner, repo } = repository();
  let moved = false;
  runner.before = (command) => {
    if (command.includes("--atomic") && !moved) {
      moved = true;
      fixture.landElsewhere("Merged meanwhile", { "other.txt": "y" });
    }
  };

  assert.equal(String(repo.publish()), "1.0.1");
  assert.equal(pushes(runner), 2);
  assert.deepEqual(fixture.originLog().slice(0, 2), ["Release 1.0.1", "Merged meanwhile"]);
  assert.deepEqual(fixture.originTags(), ["1.0.1"]);
});

test("a late major fragment joins the retried release", () => {
  start();
  fixture.land("A merge", fragmentFile("early", "minor", "### Added\n\n- Early."));
  const { runner, repo } = repository();
  let moved = false;
  runner.before = (command) => {
    if (command.includes("--atomic") && !moved) {
      moved = true;
      fixture.landElsewhere("Late major", fragmentFile("late", "major", "### Changed\n\n- Late.\n\n### Upgrading\n\n1. Do it."));
    }
  };

  assert.equal(String(repo.publish()), "2.0.0");
  const changelogText = fixture.originFile("CHANGELOG.md");
  assert.match(changelogText, /## 2\.0\.0 - 2026-02-03\n\n### Added\n\n- Early\.\n\n### Changed\n\n- Late\.\n\n### Upgrading\n\n1\. Do it\./);
  assert.deepEqual(fixture.originTags(), ["2.0.0"]);
});

test("three rejected pushes fail and leave origin unchanged", () => {
  start();
  fixture.land("A merge", { "notes.txt": "x" });
  const { runner, repo } = repository();
  runner.before = (command) => {
    if (command.includes("--atomic")) fixture.landElsewhere(`Meanwhile ${runner.calls.length}`, { [`m${runner.calls.length}.txt`]: "y" });
  };

  assert.throws(() => repo.publish(), (error) => error instanceof Failed && /rejected 3 times/.test(error.message));
  assert.equal(pushes(runner), 3);
  assert.deepEqual(fixture.originTags(), []);
  assert.ok(fixture.originLog().every((subject) => !subject.startsWith("Release")));
  assert.ok(!fixture.git("log", "--format=%s").split("\n").includes("Release 1.0.1"), "the unpushed release commit was rolled back");
  assert.equal(fixture.git("tag", "--list"), "");
});

test("the push is atomic", () => {
  start();
  fixture.land("A merge", { "notes.txt": "x" });
  const { runner, repo } = repository();
  const tagsAtSecondPush = [];
  let pushCount = 0;
  runner.before = (command) => {
    if (!command.includes("--atomic")) return;
    pushCount += 1;
    if (pushCount === 1) fixture.landElsewhere("Meanwhile", { "other.txt": "y" });
    else tagsAtSecondPush.push(...fixture.originTags());
  };

  repo.publish();

  assert.deepEqual(tagsAtSecondPush, [], "the refused push left no tag on origin");
  assert.deepEqual(fixture.originTags(), ["1.0.1"]);
});

test("an invalid fragment on main pushes no commit and no tag", () => {
  start();
  fixture.land("A merge", fragmentFile("bad", "huge", "### Added\n\n- A."));
  const before = fixture.originLog();
  const { repo } = repository();

  assert.throws(() => repo.publish(), (error) => error instanceof Invalid && /changelog\.d\/bad\.md: unknown level "huge"/.test(error.message));
  assert.deepEqual(fixture.originLog(), before);
  assert.deepEqual(fixture.originTags(), []);
  assert.deepEqual(fixture.releaseCalls, []);
  assert.equal(fixture.git("status", "--porcelain"), "");
  assert.equal(fixture.git("tag", "--list"), "");
});

test("the release commit holds only the stamped paths and the fragments", () => {
  start();
  fixture.land("Two fragments", { ...fragmentFile("one", "minor", "### Added\n\n- One."), ...fragmentFile("two", "patch", "### Fixed\n\n- Two.") });
  const { repo } = repository();

  repo.publish();

  const changed = fixture.gitIn(fixture.origin, "diff-tree", "--no-commit-id", "--name-only", "-r", "main").trim().split("\n").sort();
  assert.deepEqual(changed, ["CHANGELOG.md", "changelog.d/one.md", "changelog.d/two.md", "package-lock.json", "package.json"]);
});

test("a stray staged file stops the run", () => {
  start();
  fixture.land("A merge", { "notes.txt": "x" });
  const before = fixture.originLog();
  const { runner, repo } = repository();
  runner.before = (command) => {
    if (!command.includes("commit")) return;
    fixture.write("stray.txt", "stray\n");
    fixture.git("add", "stray.txt");
  };

  assert.throws(() => repo.publish(), (error) => error instanceof Failed && /would hold stray\.txt/.test(error.message));
  assert.deepEqual(fixture.originLog(), before);
  assert.deepEqual(fixture.originTags(), []);
});

test("a fragment with a non-ASCII name is released and deleted", () => {
  start();
  fixture.land("A merge", fragmentFile("café", "minor", "### Added\n\n- Café."));
  const { repo } = repository();

  assert.equal(String(repo.publish()), "1.1.0");
  assert.deepEqual(fixture.gitIn(fixture.origin, "ls-tree", "-r", "--name-only", "-z", "main", "--", "changelog.d").split("\0").filter(Boolean), []);
});

test("a Release subject inside a merged branch is no release point", () => {
  start();
  fixture.git("checkout", "-q", "-b", "side");
  fixture.commit("Release 9.9.9");
  fixture.git("checkout", "-q", "main");
  fixture.git("merge", "-q", "--no-ff", "-m", "Merge side", "side");
  fixture.git("push", "-q", "origin", "main");
  const { repo } = repository();

  assert.equal(String(repo.publish()), "1.0.1");
  assert.deepEqual(fixture.originTags(), ["1.0.1"]);
});

test("latest version is the max of the file and the tags", () => {
  start();
  fixture.git("tag", "2.0.0");
  fixture.git("tag", "1.9.0");
  fixture.git("tag", "v3.0.0");
  fixture.git("tag", "nightly");
  const { repo } = repository();

  assert.equal(String(repo.latestVersion()), "2.0.0");
});

test("fragments are ordered by when they were added", () => {
  start();
  fixture.land("Second name first", fragmentFile("zebra", "patch", "### Fixed\n\n- Z."));
  fixture.land("First name second", fragmentFile("apple", "patch", "### Fixed\n\n- A."));
  fixture.land("Readme", { "changelog.d/README.md": "How.\n" });
  const { repo } = repository();

  assert.deepEqual(repo.fragments().map((each) => each.path.split("/").at(-1)), ["zebra.md", "apple.md"]);
});

test("a gh release list error fails the run", () => {
  start();
  fixture.land("A merge", { "notes.txt": "x" });
  fixture.gh = () => {
    throw new Failed("gh: not logged in");
  };
  const before = fixture.originLog();
  const { repo } = repository();

  assert.throws(() => repo.publish(), /not logged in/);
  assert.deepEqual(fixture.originLog(), before);
});

test("isUnreleased is true without a release commit and false on one", () => {
  start();
  const { repo } = repository();
  assert.equal(repo.isUnreleased(), true);

  releaseCommit("1.1.0");
  fixture.git("fetch", "-q", "origin");
  assert.equal(repository().repo.isUnreleased(), false);
});
