// Spec of the stamped files: version lines in package.json and package-lock.json, the changelog section.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Release } from "../script/semver/release.js";
import { changelogText, versionIn, versionSource } from "../script/semver/stamp.js";
import { Version } from "../script/semver/version.js";
import { ROOT } from "./helpers.js";
import { changelog, packageJson, packageLock } from "./semver_fixture.js";

const next = Version.parse("1.1.0");
// A release of exactly `version`: plan from the version below it as a patch.
const releaseOf = (version = "1.1.0", date = "2026-02-01") => {
  const [major, minor, patch] = version.split(".").map(Number);
  const latest = patch > 0 ? `${major}.${minor}.${patch - 1}` : null;
  if (!latest) throw new Error("releaseOf wants a patch above zero");
  return Release.plan({ latest: Version.parse(latest), fragments: [], date: new Date(date) });
};
const changedLines = (before, after) => before.split("\n").filter((line, at) => line !== after.split("\n")[at]).length;

test("versionIn reads the version", () => {
  assert.equal(versionIn(packageJson("1.2.3")), "1.2.3");
  assert.equal(versionIn("{}"), "");
});

test("versionSource stamps package.json changing one line", () => {
  const stamped = versionSource(packageJson("1.0.0"), next);

  assert.equal(JSON.parse(stamped).version, "1.1.0");
  assert.equal(changedLines(packageJson("1.0.0"), stamped), 1);
});

test("versionSource stamps package-lock.json changing two lines", () => {
  const stamped = versionSource(packageLock("1.0.0"), next);

  assert.equal(JSON.parse(stamped).version, "1.1.0");
  assert.equal(JSON.parse(stamped).packages[""].version, "1.1.0");
  assert.equal(changedLines(packageLock("1.0.0"), stamped), 2);
});

test("an out-of-step lock file is refused", () => {
  const lock = JSON.parse(packageLock("1.0.0"));
  lock.packages[""].version = "0.9.0";

  assert.throws(() => versionSource(JSON.stringify(lock, null, 2) + "\n", next), /disagree/);
});

test("a file not in npm format is refused", () => {
  assert.throws(() => versionSource('{"version":"1.0.0"}', next), RangeError);
  assert.throws(() => versionSource(packageJson("1.0.0").replace(/\n$/, ""), next), RangeError);
});

test("changelogText inserts above the first release heading", () => {
  const before = changelog("## 1.0.0 - 2026-01-01\n\n### Added\n\n- First.\n");

  const after = changelogText(before, releaseOf("1.1.1"));

  assert.equal(after, before.replace("## 1.0.0", "## 1.1.1 - 2026-02-01\n\n## 1.0.0"));
});

test("a version that already has a section is refused", () => {
  assert.throws(() => changelogText(changelog("## 1.1.1 - 2026-02-01\n"), releaseOf("1.1.1")), /already has a section/);
});

test("a version that already has a section on another day is refused", () => {
  assert.throws(() => changelogText(changelog("## 1.1.1 - 2025-12-31\n"), releaseOf("1.1.1")), /already has a section/);
});

test("a changelog without a release heading is refused", () => {
  assert.throws(() => changelogText("# Changelog\n\nNothing yet.\n", releaseOf("1.1.1")), /no release heading/);
});

test("stamping the real CHANGELOG.md keeps its header", () => {
  const text = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");
  const header = text.slice(0, text.search(/^## \d/m));

  const stamped = changelogText(text, releaseOf("99.0.1"));

  assert.ok(stamped.startsWith(header));
  assert.ok(stamped.includes("## 99.0.1 - 2026-02-01\n\n## "));
  assert.ok(stamped.endsWith(text.slice(header.length)));
});
