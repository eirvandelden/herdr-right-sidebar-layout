// Spec of the surface rules of this repository: layouts, mods, options and choices.
import assert from "node:assert/strict";
import { test } from "node:test";
import { all, ids } from "../script/semver/rules.js";

const snapshot = (files) => ({ paths: Object.keys(files), read: (path) => files[path] ?? "" });
const rule = (id) => all().find((each) => each.id === id);
const layout = { options: { sheet_margin: { choices: [{ value: "4" }, { value: 8 }] }, pane_gaps: {} } };
const tree = {
  "layouts/right.json": JSON.stringify(layout),
  "layouts/left.json": "{}",
  "mods/tabs-right/main.js": "",
  "mods/tabs-right/mod.json": "",
  "mods/pane-right/main.js": "",
  "mods/stray.txt": "",
  "README.md": "",
};

test("ids name the four rules", () => {
  assert.deepEqual(ids(), ["layout", "mod", "option", "choice"]);
});

test("layout names each layouts json", () => {
  assert.deepEqual([...rule("layout").extract(snapshot(tree))].sort(), ["left", "right"]);
});

test("mod names each folder under mods", () => {
  assert.deepEqual([...rule("mod").extract(snapshot(tree))].sort(), ["pane-right", "tabs-right"]);
});

test("option names each top-level option", () => {
  assert.deepEqual([...rule("option").extract(snapshot(tree))].sort(), ["right.pane_gaps", "right.sheet_margin"]);
});

test("choice names each choice value", () => {
  assert.deepEqual([...rule("choice").extract(snapshot(tree))].sort(), ["right.sheet_margin=4", "right.sheet_margin=8"]);
});

test("a file inside a mod folder is not surface", () => {
  const names = [...rule("mod").extract(snapshot(tree))];

  assert.ok(!names.includes("main.js") && !names.includes("stray.txt"));
});

test("a layout that does not parse throws", () => {
  assert.throws(() => rule("option").extract(snapshot({ "layouts/right.json": "{" })), SyntaxError);
});
