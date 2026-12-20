// The generic modules are the port of MVPA.css's tool, so they stay free of this repository's names.
// Only rules.js and stamp.js name this repository.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT } from "./helpers.js";

const FOLDER = join(ROOT, "script/semver");
const GENERIC = ["errors", "shell", "level", "version", "front_matter", "fragment", "release", "snapshot", "surface_change", "pull_request", "repository", "semver"];
const SPECIFIC = ["rules", "stamp"];
const FORBIDDEN = ["herdr", "layouts/", "mods/", "package.json", "package-lock", "CHANGELOG.md", "npm"];

test("generic files name no repository paths", () => {
  for (const name of GENERIC) {
    const source = readFileSync(join(FOLDER, `${name}.js`), "utf8");
    for (const word of FORBIDDEN) assert.ok(!source.includes(word), `${name}.js names ${word}`);
  }
});

test("every module is generic or repository-specific", () => {
  const modules = readdirSync(FOLDER).filter((file) => file.endsWith(".js")).map((file) => file.slice(0, -3));

  assert.deepEqual([...modules].sort(), [...GENERIC, ...SPECIFIC].sort());
});

test("semver.js re-exports every module", () => {
  const barrel = readFileSync(join(FOLDER, "semver.js"), "utf8");

  for (const name of [...GENERIC.filter((each) => each !== "semver"), ...SPECIFIC]) assert.ok(barrel.includes(`"./${name}.js"`), `semver.js lacks ${name}`);
});
