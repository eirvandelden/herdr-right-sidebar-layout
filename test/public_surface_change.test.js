// Spec of SurfaceChange and Verdict: what a pull request removed, and the verdict for each level.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { Level } from "../script/semver/level.js";
import { SurfaceChange, Verdict } from "../script/semver/surface_change.js";
import { Fixture } from "./semver_fixture.js";

let fixture;
afterEach(() => fixture?.cleanup());

const level = (name) => Level.parse(name);
const RIGHT = { options: { sheet_margin: { choices: [{ value: "4" }, { value: "8" }] }, pane_gaps: { choices: [{ value: "off" }] } } };
const json = (value) => JSON.stringify(value, null, 2) + "\n";

// A pull request branch with one commit that changes files; `remove` lists paths to delete.
function branch(files = {}, remove = []) {
  fixture.git("checkout", "-q", "-b", "pr");
  for (const path of remove) fixture.git("rm", "-q", "-r", path);
  fixture.commit("The change", files);
}
const change = () => SurfaceChange.between({ base: "origin/main", head: "HEAD", root: fixture.work });

test("a removed layout fails below major", () => {
  fixture = Fixture.create();
  branch({}, ["layouts/right.json"]);

  const verdict = change().check(level("minor"));

  assert.ok(change().removed.includes("layout:right"));
  assert.equal(verdict.passed, false);
  assert.ok(verdict.lines.some((line) => line.startsWith("layout:right was removed or renamed, which needs level: major (this is minor)")));
});

test("a removed mod fails below major", () => {
  fixture = Fixture.create();
  branch({}, ["mods/pane-right"]);

  const verdict = change().check(level("patch"));

  assert.equal(verdict.passed, false);
  assert.match(verdict.lines.join("\n"), /mod:pane-right was removed/);
});

test("a removed option fails below major", () => {
  fixture = Fixture.create();
  branch({ "layouts/right.json": json({ options: { pane_gaps: RIGHT.options.pane_gaps } }) });

  const verdict = change().check(level("minor"));

  assert.match(verdict.lines.join("\n"), /option:right\.sheet_margin was removed/);
});

test("a removed choice fails below major", () => {
  fixture = Fixture.create();
  const options = { ...RIGHT.options, sheet_margin: { choices: [{ value: "8" }] } };
  branch({ "layouts/right.json": json({ options }) });

  const verdict = change().check(level("minor"));

  assert.deepEqual(change().removed, ["choice:right.sheet_margin=4"]);
  assert.match(verdict.lines.join("\n"), /choice:right\.sheet_margin=4 was removed/);
});

test("major accepts any removal", () => {
  fixture = Fixture.create();
  branch({}, ["layouts/right.json", "mods/pane-right"]);

  const verdict = change().check(level("major"));

  assert.equal(verdict.passed, true);
  assert.deepEqual(verdict.lines, []);
});

test("an override covers only its own rule", () => {
  fixture = Fixture.create();
  branch({}, ["layouts/right.json"]);

  const covered = change().check(level("minor"), { overrides: { layout: "no longer needed" } });
  const other = change().check(level("minor"), { overrides: { mod: "wrong rule" } });

  assert.equal(covered.passed, false, "removing the layout also removes its options");
  assert.ok(covered.lines.includes("override layout: no longer needed"));
  assert.equal(other.passed, false);
});

test("an override for every removed rule passes and prints each one", () => {
  fixture = Fixture.create();
  branch({}, ["mods/pane-right"]);

  const verdict = change().check(level("minor"), { overrides: { mod: "folded into tabs-right" } });

  assert.equal(verdict.passed, true);
  assert.deepEqual(verdict.lines, ["override mod: folded into tabs-right"]);
});

test("a removal already on the base is not blamed", () => {
  fixture = Fixture.create();
  fixture.git("checkout", "-q", "-b", "pr");
  fixture.git("rm", "-q", "-r", "mods/pane-right");
  fixture.commit("The pull request removes it");
  fixture.git("checkout", "-q", "main");
  fixture.git("rm", "-q", "-r", "mods/pane-right");
  fixture.land("Main removed it first");
  fixture.git("fetch", "-q", "origin");
  fixture.git("checkout", "-q", "pr");

  assert.deepEqual(change().removed, []);
  assert.equal(change().check(level("patch")).passed, true);
});

test("added surface passes at patch", () => {
  fixture = Fixture.create();
  branch({ "layouts/left.json": json({ options: { more: { choices: [{ value: "x" }] } } }), "mods/new-mod/main.js": "" });

  assert.deepEqual(change().removed, []);
  assert.equal(change().check(level("patch")).passed, true);
});

test("passed is true without failures", () => {
  assert.equal(new Verdict([], []).passed, true);
  assert.equal(new Verdict(["bad"], []).passed, false);
});

test("lines put failures before overrides", () => {
  assert.deepEqual(new Verdict(["failure"], ["override x: y"]).lines, ["failure", "override x: y"]);
});
