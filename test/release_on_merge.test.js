// Spec of the release command, end to end: real git against a bare origin, fake gh and npm executables.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { afterEach, test } from "node:test";
import { join } from "node:path";
import { ROOT } from "./helpers.js";
import { Fixture, fragment } from "./semver_fixture.js";

const RELEASE = join(ROOT, "script/semver/bin/release.js");
let fixture;

afterEach(() => fixture?.cleanup());

function release(extraEnv = {}) {
  const env = { ...fixture.env, ...extraEnv };
  return spawnSync("node", [RELEASE], { cwd: fixture.work, env, encoding: "utf8" });
}

function landFragments(...pairs) {
  fixture.git("checkout", "-q", "-b", "work");
  for (const [name, text] of pairs) fixture.commit(`Add ${name}`, { [`changelog.d/${name}.md`]: text });
  fixture.git("checkout", "-q", "main");
  fixture.git("merge", "-q", "--ff-only", "work");
  fixture.git("push", "-q", "origin", "main");
}

test("two fragments release one major version", () => {
  fixture = Fixture.create();
  fixture.installFakeTools();
  landFragments(
    ["add-thing", fragment("minor", "### Added\n\n- A thing.\n\n### Fixed\n\n- A bug.")],
    ["break-thing", fragment("major", "### Changed\n\n- A break.\n\n### Upgrading\n\n1. Do the first step.")],
  );

  const result = release({ GITHUB_ACTIONS: "true" });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "released 2.0.0\n");
  assert.equal(fixture.originLog()[0], "Release 2.0.0");
  assert.deepEqual(fixture.originTags(), ["2.0.0"]);
  const changelog = fixture.originFile("CHANGELOG.md");
  assert.match(changelog, /## 2\.0\.0 - \d{4}-\d\d-\d\d\n\n### Added\n\n- A thing\.\n\n### Changed\n\n- A break\.\n\n### Fixed\n\n- A bug\.\n\n### Upgrading\n\n1\. Do the first step\.\n\n## 1\.0\.0/);
  assert.equal(JSON.parse(fixture.originFile("package.json")).version, "2.0.0");
  assert.ok(fixture.originFiles().every((path) => !path.startsWith("changelog.d/")));
  assert.match(fixture.fakeLog("gh.log"), /^release create 2\.0\.0 --verify-tag --title 2\.0\.0 --notes ## 2\.0\.0 - /);
});

test("the release command prints nothing to release on a release commit tip", () => {
  fixture = Fixture.create();
  fixture.installFakeTools();
  assert.equal(release({ GITHUB_ACTIONS: "true" }).stdout, "released 1.0.1\n");

  const again = release({ GITHUB_ACTIONS: "true" });

  assert.equal(again.status, 0, again.stderr);
  assert.equal(again.stdout, "nothing to release\n");
});

test("the release command refuses outside GitHub Actions", () => {
  fixture = Fixture.create();
  fixture.installFakeTools();
  fixture.write("scratch.txt", "keep me");
  fixture.git("add", "scratch.txt");
  const head = fixture.git("rev-parse", "HEAD");

  const result = release({ GITHUB_ACTIONS: "" });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /GitHub Actions/);
  assert.equal(fixture.git("rev-parse", "HEAD"), head);
  assert.equal(fixture.read("scratch.txt"), "keep me");
  assert.deepEqual(fixture.originTags(), []);
});

test("the release command prints the released version", () => {
  fixture = Fixture.create();
  fixture.installFakeTools();

  const result = release({ GITHUB_ACTIONS: "true" });

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, "released 1.0.1\n");
});

test("the release command prints an error and exits one", () => {
  fixture = Fixture.create();
  fixture.installFakeTools();
  landFragments(["bad", fragment("huge")]);

  const result = release({ GITHUB_ACTIONS: "true" });

  assert.equal(result.status, 1);
  assert.match(result.stderr, /changelog\.d\/bad\.md: unknown level "huge"/);
  assert.deepEqual(fixture.originTags(), []);
});
