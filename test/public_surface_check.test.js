// Spec of the surface check: the fragments a pull request adds, and the bin/surface.js command.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { rmSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { PullRequest } from "../script/semver/pull_request.js";
import { ROOT } from "./helpers.js";
import { Fixture, fragment } from "./semver_fixture.js";

const SURFACE = join(ROOT, "script/semver/bin/surface.js");
let fixture;
afterEach(() => fixture?.cleanup());

const FRAGMENT_OK = fragment("minor", "### Added\n\n- A.");

function pullRequest(files = {}, { remove = [], existing = {} } = {}) {
  for (const [path, text] of Object.entries(existing)) fixture.land("Existing fragment", { [path]: text });
  fixture.git("fetch", "-q", "origin");
  fixture.git("checkout", "-q", "-b", "pr");
  for (const path of remove) fixture.git("rm", "-q", "-r", path);
  fixture.commit("The change", files);
}
const verdict = () => new PullRequest({ base: "origin/main", head: "HEAD", root: fixture.work }).verdict();
const surface = (...args) => spawnSync("node", [SURFACE, ...args], { cwd: fixture.work, env: fixture.env, encoding: "utf8" });

test("an invalid fragment fails and names its file", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/bad.md": fragment("huge") });

  const result = verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines[0], /changelog\.d\/bad\.md: unknown level "huge"/);
});

test("a pull request without a fragment passes as a patch", () => {
  fixture = Fixture.create();
  pullRequest({ "notes.txt": "x" });

  assert.equal(verdict().passed, true);
});

test("editing a fragment the pull request did not add fails", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/old.md": fragment("patch", "### Changed\n\n- Edited.") }, { existing: { "changelog.d/old.md": FRAGMENT_OK } });

  const result = verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines[0], /changelog\.d\/old\.md: a pull request may add a fragment, never edit or delete one/);
});

test("deleting a fragment the pull request did not add fails", () => {
  fixture = Fixture.create();
  pullRequest({}, { remove: ["changelog.d/old.md"], existing: { "changelog.d/old.md": FRAGMENT_OK } });

  const result = verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines[0], /changelog\.d\/old\.md/);
});

test("renaming a fragment the pull request did not add fails", () => {
  fixture = Fixture.create();
  fixture.land("Existing fragment", { "changelog.d/pending.md": FRAGMENT_OK });
  fixture.git("fetch", "-q", "origin");
  fixture.git("checkout", "-q", "-b", "pr");
  fixture.git("mv", "changelog.d/pending.md", "changelog.d/pending.txt");
  fixture.commit("Rename the fragment");

  const result = verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines.join("\n"), /changelog\.d\/pending\.md: a pull request may add a fragment, never edit or delete one/);
  assert.match(result.lines.join("\n"), /changelog\.d\/pending\.txt: a fragment is a \.md file/);
});

test("replacing a fragment with a symlink fails", () => {
  fixture = Fixture.create();
  fixture.land("Existing fragment", { "changelog.d/old.md": FRAGMENT_OK, "other.md": "Not a fragment.\n" });
  fixture.git("fetch", "-q", "origin");
  fixture.git("checkout", "-q", "-b", "pr");
  rmSync(join(fixture.work, "changelog.d/old.md"));
  symlinkSync("../other.md", join(fixture.work, "changelog.d/old.md"));
  fixture.commit("Point the fragment elsewhere");

  const result = verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines[0], /changelog\.d\/old\.md: a pull request may add a fragment, never edit or delete one/);
});

test("a fragment with a non-ASCII name passes", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/café.md": FRAGMENT_OK });

  const result = verdict();

  assert.equal(result.passed, true, result.lines.join("\n"));
});

test("the README is not a fragment", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/README.md": "How to write one.\n" });

  assert.equal(verdict().passed, true);
});

test("the fragments are read at head, not from the working tree", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/bad.md": fragment("huge") });
  fixture.git("checkout", "-q", "main");

  const result = new PullRequest({ base: "origin/main", head: "pr", root: fixture.work }).verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines[0], /changelog\.d\/bad\.md: unknown level "huge"/);
});

test("a file in changelog.d that is not a markdown fragment fails", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/my-branch.markdown": FRAGMENT_OK });

  const result = verdict();

  assert.equal(result.passed, false);
  assert.match(result.lines[0], /changelog\.d\/my-branch\.markdown: a fragment is a \.md file/);
});

test("the check exits one below major without an override", () => {
  fixture = Fixture.create();
  pullRequest({ "changelog.d/pr.md": FRAGMENT_OK }, { remove: ["mods/pane-right"] });

  const result = surface("origin/main", "HEAD");

  assert.equal(result.status, 1);
  assert.match(result.stdout, /mod:pane-right was removed or renamed/);
});

test("the check exits zero and prints the rule id and reason", () => {
  fixture = Fixture.create();
  const front = "overrides:\n  mod: folded into tabs-right\n";
  pullRequest({ "changelog.d/pr.md": fragment("minor", "### Changed\n\n- Folded.", front) }, { remove: ["mods/pane-right"] });

  const result = surface("origin/main", "HEAD");

  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, "override mod: folded into tabs-right\n");
});

test("a major fragment passes", () => {
  fixture = Fixture.create();
  const major = fragment("major", "### Changed\n\n- Gone.\n\n### Upgrading\n\n1. Use tabs-right.");
  pullRequest({ "changelog.d/pr.md": major }, { remove: ["mods/pane-right"] });

  const result = surface("origin/main", "HEAD");

  assert.equal(result.status, 0, result.stdout);
  assert.equal(result.stdout, "");
});

test("the highest level of several fragments counts", () => {
  fixture = Fixture.create();
  const major = fragment("major", "### Changed\n\n- Gone.\n\n### Upgrading\n\n1. Use tabs-right.");
  pullRequest({ "changelog.d/a.md": FRAGMENT_OK, "changelog.d/b.md": major }, { remove: ["layouts/right.json"] });

  assert.equal(verdict().passed, true);
});

test("wrong arguments exit two", () => {
  fixture = Fixture.create();

  assert.equal(surface().status, 2);
  assert.equal(surface("only-base").status, 2);
  assert.match(surface().stderr, /usage/);
});
