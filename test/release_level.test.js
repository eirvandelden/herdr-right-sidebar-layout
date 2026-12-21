// Spec of Level: parsing, ranking and the major check.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Invalid } from "../script/semver/errors.js";
import { Level } from "../script/semver/level.js";

test("Level.parse refuses an unknown level", () => {
  assert.throws(() => Level.parse("huge"), Invalid);
  assert.throws(() => Level.parse(undefined), Invalid);
  assert.equal(Level.parse("minor").toString(), "minor");
});

test("Level.max picks the highest", () => {
  const levels = ["patch", "major", "minor"].map((name) => Level.parse(name));

  assert.equal(String(Level.max(levels)), "major");
  assert.equal(Level.max([]), undefined);
});

test("Level#compareTo ranks patch below minor below major", () => {
  const [patch, minor, major] = ["patch", "minor", "major"].map((name) => Level.parse(name));

  assert.ok(patch.compareTo(minor) < 0 && minor.compareTo(major) < 0 && major.compareTo(patch) > 0);
  assert.equal(minor.compareTo(Level.parse("minor")), 0);
});

test("Level#isMajor", () => {
  assert.equal(Level.parse("major").isMajor, true);
  assert.equal(Level.parse("minor").isMajor, false);
});
