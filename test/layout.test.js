// Spec of layouts/right.json: the sidebar on the right, the sheet, the option patches, and the mirror
// edits that tell it apart from herdr-app's shipped main layout.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { childIds, findNode, layout, modsIn, nodeIds, shippedPath, unlessShipped } from "./helpers.js";

const SHIPPED_MAIN = "layouts/main.json";
const MARGINS = ["sheet-left-margin", "sheet-right-margin", "work-bottom"];
const SHEET = {
  background: "background",
  corners: { radii: [11, 11, 11, 11], outside: "chrome" },
  divider: { width: 1, color: "border" },
};
const MAIN_BLOCK = {
  background: "border",
  content: {
    tab: "active",
    pane: {
      gap: 1,
      background: "background",
      border: { width: 1, color: "background" },
      focus: { width: 1, color: "accent" },
      focus_lone: false,
      veil: 0.15,
      lone: true,
      header: { content: { mod: "pane-right" }, program_background: true, height: 32 },
    },
  },
};

const slice = (object, ...keys) => Object.fromEntries(keys.filter((key) => key in object).map((key) => [key, object[key]]));
const shippedMain = () => JSON.parse(readFileSync(shippedPath(SHIPPED_MAIN), "utf8"));
const patchedIds = () =>
  Object.values(layout().options).flatMap((option) => Object.values(option.set).flatMap(Object.keys));

// The nine mirror edits: shipped main.json becomes right.json. The object it receives is its own copy.
function withTheMirrorEdits(root) {
  const [, work] = root.children;
  const body = findNode(work, "work-body");
  root.children = [withTheWorkExtras(work), findNode(layout(), "sidebar")]; // 1
  delete root.preview; // 2
  Object.assign(root, slice(layout(), "cloned_from")); // 3
  root.options = { pane_gaps: root.options.pane_gaps, sheet_margin: layout().options.sheet_margin }; // 4
  for (const patch of Object.values(root.options.pane_gaps.set)) delete patch.panel; // 5
  delete body.children[0].hidden; // 6
  return root;
}

function withTheWorkExtras(work) {
  findNode(work, "tabs").content = { mod: "tabs-right" }; // 7
  const sheet = findNode(work, "sheet");
  sheet.children = sheet.children.filter((child) => child.id !== "panel"); // 8
  findNode(work, "main").content.pane.header.content.mod = "pane-right"; // 9
  return work;
}

// The keys two matching objects share keep one relative order; array elements pair up by id. The sidebar
// is authored here, not mirrored, so it is left out.
function assertSameKeyOrder(shipped, ours, path) {
  if (shipped?.id === "sidebar") return;
  if (Array.isArray(shipped) && Array.isArray(ours)) {
    shipped.forEach((item, index) => {
      const match = item?.id ? ours.find((other) => other?.id === item.id) : ours[index];
      if (match) assertSameKeyOrder(item, match, `${path}[${item?.id ?? index}]`);
    });
  } else if (shipped && ours && typeof shipped === "object" && typeof ours === "object") {
    const shared = Object.keys(shipped).filter((key) => key in ours);
    const inOurOrder = Object.keys(ours).filter((key) => key in shipped);
    assert.deepEqual(inOurOrder, shared, `${path}: key order differs from the shipped layout`);
    for (const key of shared) assertSameKeyOrder(shipped[key], ours[key], `${path}.${key}`);
  }
}

test("the sidebar is the last child of the root", () => {
  assert.deepEqual(childIds(layout()), ["work", "sidebar"]);
});

test("the root sets no theme", () => {
  assert.equal("theme" in layout(), false);
});

test("the root paints chrome with main's terminal padding and no divider", () => {
  assert.equal(layout().background, "chrome");
  assert.deepEqual(layout().terminal_padding, [6, 18]);
  assert.equal("divider" in layout(), false, "the root divider between the work column and the sidebar must go");
});

test("the layout names space-folders and tabs-right, and no other spaces mod", () => {
  const mods = modsIn(layout());

  assert.ok(mods.includes("space-folders"));
  assert.ok(mods.includes("tabs-right"));
  assert.deepEqual(mods.filter((mod) => /^spaces?(-|$)/.test(mod)), ["space-folders"]);
});

test("the work column holds tabs, work-body, work-bottom", () => {
  assert.deepEqual(childIds(findNode(layout(), "work")), ["tabs", "work-body", "work-bottom"]);
});

test("the tabs bar shows the tabs-right clone", () => {
  assert.equal(findNode(layout(), "tabs")?.content?.mod, "tabs-right");
  assert.equal(modsIn(layout()).includes("tabs"), false);
});

test("the sheet holds only the main block", () => {
  assert.deepEqual(childIds(findNode(layout(), "work-body")), ["sheet-left-margin", "sheet", "sheet-right-margin"]);
  assert.deepEqual(childIds(findNode(layout(), "sheet")), ["main"]);
  assert.equal(findNode(layout(), "panel"), undefined);
});

test("the sheet holds the ported look", () => {
  assert.deepEqual(slice(findNode(layout(), "sheet"), "background", "corners", "divider"), SHEET);
  assert.deepEqual(slice(findNode(layout(), "main"), "background", "content"), MAIN_BLOCK);
});

test("every pane header shows the pane-right clone", () => {
  const header = findNode(layout(), "main").content.pane.header;

  assert.equal(header.content.mod, "pane-right");
  assert.equal(header.height, 32);
  assert.ok(header.program_background);
  assert.equal(modsIn(layout()).includes("pane"), false);
});

test("the sidebar keeps the space-folders and agents lists", () => {
  const sidebar = findNode(layout(), "sidebar");

  assert.notEqual(sidebar, undefined, "right.json has no sidebar");
  assert.deepEqual(modsIn(sidebar).filter((mod) => ["space-folders", "agents"].includes(mod)).sort(), ["agents", "space-folders"]);
});

test("the sidebar holds only the lists", () => {
  assert.deepEqual(childIds(findNode(layout(), "sidebar")), ["sidebar-lists"]);
  assert.deepEqual(childIds(findNode(layout(), "sidebar-lists")), ["spaces", "agents"]);
  for (const id of ["brand", "sidebar-footer", "status"]) {
    assert.equal(findNode(layout(), id), undefined, `${id} is still in right.json`);
  }
});

test("sheet_margin sets the three margins", () => {
  const option = layout().options.sheet_margin;
  const patches = option.set;
  const asMargins = (patch) => Object.fromEntries(MARGINS.map((id) => [id, patch]));

  assert.deepEqual(option.choices.map((choice) => choice.value), ["0", "4", "8", "12"]);
  assert.deepEqual(Object.keys(patches), ["0", "4", "12"]);
  assert.deepEqual(patches["0"], asMargins({ hidden: true }));
  for (const value of ["4", "12"]) assert.deepEqual(patches[value], asMargins({ size: { px: Number(value) } }));
});

test("the authored margins match the default", () => {
  const option = layout().options.sheet_margin;

  assert.equal(option.default, "8");
  for (const id of MARGINS) {
    assert.deepEqual(findNode(layout(), id).size, { px: 8 }, id);
    assert.equal("hidden" in findNode(layout(), id), false, id);
  }
});

test("pane_gaps rounds each pane instead of the sheet", () => {
  const patches = layout().options.pane_gaps.set;

  assert.deepEqual(Object.keys(patches), ["4", "8", "12"]);
  for (const [value, patch] of Object.entries(patches)) {
    assert.equal(patch.sheet.corners, null, value);
    assert.equal(patch.main.content.pane.gap, Number(value), value);
    assert.deepEqual(patch.main.content.pane.corners.radii, [11, 11, 11, 11], value);
  }
});

test("every option patch names one node that exists once", () => {
  const counts = new Map();
  for (const id of nodeIds(layout())) counts.set(id, (counts.get(id) ?? 0) + 1);

  for (const id of patchedIds()) {
    assert.notEqual(findNode(layout(), id), undefined, `an option patches ${id}, which right.json lacks`);
    assert.equal(counts.get(id), 1, `${id} must occur exactly once in right.json`);
  }
  assert.deepEqual([...counts].filter(([, count]) => count > 1).map(([id]) => id), [], "right.json repeats node ids");
});

test("the two options patch disjoint nodes", () => {
  const byOption = Object.fromEntries(
    Object.entries(layout().options).map(([name, option]) => [
      name,
      [...new Set(Object.values(option.set).flatMap(Object.keys))],
    ]),
  );
  const [first, second] = Object.values(byOption);

  assert.deepEqual(Object.keys(byOption), ["pane_gaps", "sheet_margin"]);
  assert.deepEqual(first.filter((id) => second.includes(id)), []);
});

test(
  "against shipped main.json: equals it after the mirror edits",
  { skip: unlessShipped(SHIPPED_MAIN) },
  () => {
    assert.deepEqual(layout(), withTheMirrorEdits(shippedMain()));
  },
);

test("against shipped main.json: keeps its key order", { skip: unlessShipped(SHIPPED_MAIN) }, () => {
  assertSameKeyOrder(shippedMain(), layout(), "root");
});
