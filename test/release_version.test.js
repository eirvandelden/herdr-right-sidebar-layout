// Spec of Version: strict parsing, bumping and ordering.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Level } from "../script/semver/level.js";
import { Version } from "../script/semver/version.js";

const bump = (text, level) => Version.parse(text).bump(Level.parse(level)).toString();

test("Version.parse refuses a v prefix and partial versions", () => {
  for (const text of ["v1.0.0", "1.0", "1.0.0.0", "1.0.0-rc1", "", undefined]) {
    assert.throws(() => Version.parse(text), RangeError, String(text));
  }
  assert.equal(Version.parse("10.20.30").toString(), "10.20.30");
});

test("Version#bump resets lower parts", () => {
  assert.equal(bump("1.2.3", "patch"), "1.2.4");
  assert.equal(bump("1.2.3", "minor"), "1.3.0");
  assert.equal(bump("1.2.3", "major"), "2.0.0");
});

test("Version.max picks the highest", () => {
  const versions = ["0.9.9", "1.10.0", "1.2.0"].map((text) => Version.parse(text));

  assert.equal(String(Version.max(versions)), "1.10.0");
  assert.equal(Version.max([]), undefined);
});

test("Version#compareTo compares numerically", () => {
  assert.ok(Version.parse("1.10.0").compareTo(Version.parse("1.9.0")) > 0);
  assert.equal(Version.parse("1.0.0").compareTo(Version.parse("1.0.0")), 0);
});
