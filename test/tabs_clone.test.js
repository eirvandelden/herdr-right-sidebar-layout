// Spec of mods/tabs-right: the tabs bar of the right layout, cloned from Herdr's sheet-tabs mod.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { cloneOf, herdrAppCheck, modFile, modFolder, shippedPath, unlessHerdrApp, unlessShipped } from "./helpers.js";

const HEADER =
  "// Tabs bar of the right layout. Cloned from Herdr's sheet-tabs mod (Apache-2.0, see\n" +
  "// LICENSE-APACHE); this copy is changed: no panel code, window icons from its own folder.\n";
const RENAMES = [
  ["mods/sheet-tabs/", "mods/tabs-right/"],
  ["mods/tabs/win-", "mods/tabs-right/win-"],
];
const EDITS = [
  [/^import \{ Button, h_flex.*\n/m, 'import { h_flex, Scrollbar, ScrollHandle } from "gpui-base";\n'],
  [/^import \{ spaces, panes, checking.*\n/m, 'import { spaces, panes, run, openOverlay, theme, window, layout, settings } from "herdr";\n'],
  [/^import \{ SIDEBAR.*\n/m, ""],
  [/^function shownPanel.*?(?=^export default class)/ms, ""],
  [/ {2}savePanel\(space, value\).*?(?= {2}\/\/ One tab per wheel notch)/s, ""],
  [/ {2}\/\/ The first space follows.*?(?= {2}render\(cx\) \{)/s, ""],
  [
    /    const root = layout\(\), sidebar.*?      : 0;\n/s,
    "    const root = layout(), w = window();\n" +
      '    const lightsPadding = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights\n' +
      "      ? Math.max(0, (root.traffic_lights[0] + 64) / settings().zoom)\n      : 0;\n",
  ],
  [/ {4}const enabled = shared.*\n/, ""],
  [/ {4}const restore = .*\n/, ""],
  [" - captions - restore - 28 < 90", " - captions - 28 < 90"],
  [" - right - restore - captionWidth - 28;", " - right - captionWidth - 28;"],
  [/ {4}\/\/ Keep room for the active tab.*?(?= {4}const tabWidth)/s, ""],
  ["const tabWidth = tabRoom - (panelLabels ? panelWidths : panelIcons ? iconWidths : 0);", "const tabWidth = tabRoom;"],
  [/ {4}const panel = findNode\(root, "panel"\).*?(?= {4}const windowIcon)/s, ""],
  [/ {6}\.when\(Boolean\(sidebar\?\.hidden\).*?(?= {6}\.child\(div\(\)\.relative\(\)\.flex_initial)/s, ""],
  [/ {8}\.when\(panelIcons && enabled\.includes\("files"\).*\n/, ""],
  [/ {8}\.when\(panelIcons && enabled\.includes\("changes"\).*\n/, ""],
];
const SHIPPED_TABS = "mods/sheet-tabs";
const SHIPPED_WINDOW_ICONS = "mods/tabs";
const NOT_ASSETS = ["main.js", "mod.json", "jsconfig.json", "sidebar.js", "preview.svg"];

const shipped = (path) => readFileSync(shippedPath(path), "utf8");
const sameBytes = (name, from, to) => assert.deepEqual(readFileSync(join(to, name)), readFileSync(join(from, name)), name);

test("main.js starts with its licence header", () => {
  assert.ok(modFile("tabs-right", "main.js").startsWith(HEADER));
});

test("draws connected tabs from its own feet", () => {
  const source = modFile("tabs-right", "main.js");

  assert.ok(source.includes('foot("left")'));
  assert.ok(source.includes('foot("right")'));
  assert.ok(source.includes("mods/tabs-right/foot-"));
  assert.ok(source.includes(".bg(sheetColor ?? t.background)"));
  assert.equal(source.includes("sidebar"), false);
  assert.equal(source.includes("border_b("), false);
});

test("keeps no panel state", () => {
  const source = modFile("tabs-right", "main.js");

  for (const term of ["panel-body", "syncPanel", "workspace.panels", "panelButton", "localStorage"]) {
    assert.equal(source.includes(term), false, term);
  }
  assert.doesNotMatch(source, /\bshared\b/);
});

test(
  "against sheet-tabs: main.js is sheet-tabs with the renames, the header and the hand edits",
  { skip: unlessShipped(`${SHIPPED_TABS}/main.js`) },
  () => {
    const expected = cloneOf(shipped(`${SHIPPED_TABS}/main.js`), { header: HEADER, renames: RENAMES, edits: EDITS });

    assert.equal(modFile("tabs-right", "main.js"), expected);
  },
);

test(
  "against sheet-tabs: mod.json is sheet-tabs' plus cloned_from sheet-tabs",
  { skip: unlessShipped(`${SHIPPED_TABS}/mod.json`) },
  () => {
    const expected = { ...JSON.parse(shipped(`${SHIPPED_TABS}/mod.json`)), cloned_from: { name: "sheet-tabs", version: "0.1.20" } };

    assert.deepEqual(JSON.parse(modFile("tabs-right", "mod.json")), expected);
  },
);

test(
  "against sheet-tabs: the other files are sheet-tabs' and the tabs mod's window icons",
  { skip: unlessShipped(`${SHIPPED_TABS}/main.js`, SHIPPED_WINDOW_ICONS) },
  () => {
    const folder = shippedPath(SHIPPED_TABS);
    const assets = readdirSync(folder).filter((name) => !NOT_ASSETS.includes(name) && !name.endsWith(".d.ts"));
    const icons = readdirSync(shippedPath(SHIPPED_WINDOW_ICONS)).filter((name) => /^win-.*\.svg$/.test(name));

    assert.notEqual(icons.length, 0);
    for (const name of assets) {
      assert.ok(existsSync(join(modFolder("tabs-right"), name)), `no ${name}`);
      sameBytes(name, folder, modFolder("tabs-right"));
    }
    for (const name of icons) sameBytes(name, shippedPath(SHIPPED_WINDOW_ICONS), modFolder("tabs-right"));
  },
);

test("herdr-app accepts it", { skip: unlessHerdrApp }, () => {
  const { ok, output } = herdrAppCheck(modFolder("tabs-right"));

  assert.ok(ok, output);
});
