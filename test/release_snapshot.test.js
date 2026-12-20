// Spec of Snapshot: a read-only view of the tree at a ref.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { Shell } from "../script/semver/shell.js";
import { Snapshot } from "../script/semver/snapshot.js";
import { Fixture } from "./semver_fixture.js";

let fixture;
afterEach(() => fixture?.cleanup());

const snapshot = (ref) => Snapshot.at(ref, { runner: new Shell(fixture.work, { env: fixture.env }) });

test("paths lists the tree at the ref", () => {
  fixture = Fixture.create();
  fixture.commit("Later", { "later.txt": "x" });

  assert.ok(snapshot("HEAD").paths.includes("later.txt"));
  assert.ok(!snapshot("HEAD~1").paths.includes("later.txt"));
  assert.ok(snapshot("HEAD").paths.includes("mods/tabs-right/main.js"));
});

test("read gives the file at the ref", () => {
  fixture = Fixture.create();
  fixture.commit("Later", { "later.txt": "later" });

  assert.equal(snapshot("HEAD").read("later.txt"), "later");
});

test("read gives an empty string for an absent path", () => {
  fixture = Fixture.create();

  assert.equal(snapshot("HEAD").read("nothing.txt"), "");
});
