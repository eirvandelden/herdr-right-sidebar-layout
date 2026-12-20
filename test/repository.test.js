// Spec of what the installer links and what a release states: the tracked files, the ignored generated
// files, the mods' imports, the mods through links, and the changelog.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { ROOT, git, herdrAppCheck, unlessHerdrApp } from "./helpers.js";

const PATH_IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*["'](\.{0,2}\/[^"']*)["']/g;
const MODS = ["tabs-right", "pane-right"];
const EXPECTED_FILES = [
  "layouts/right.json",
  ...["close.svg", "main.js", "mod.json", "split-down.svg", "split-right.svg", "unzoom.svg", "zoom.svg"].map((name) => `mods/pane-right/${name}`),
  ...["foot-left.svg", "foot-right.svg", "main.js", "mod.json", "win-close.svg", "win-max.svg", "win-min.svg", "win-restore.svg"].map(
    (name) => `mods/tabs-right/${name}`,
  ),
];

const trackedFiles = () => git("ls-files", "-z", "--", "layouts", "mods").stdout.split("\0").filter(Boolean).sort();

// { mod: ["<file> imports <specifier>"] } for each mod with a path import.
function pathImports(modsRoot) {
  const found = {};
  const mods = readdirSync(modsRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const mod of mods.sort()) {
    const folder = join(modsRoot, mod);
    const hits = readdirSync(folder, { recursive: true })
      .filter((file) => /\.(js|mjs|cjs)$/.test(file))
      .sort()
      .flatMap((file) =>
        [...readFileSync(join(folder, file), "utf8").matchAll(PATH_IMPORT)].map((match) => `${file} imports ${match[1]}`),
      );
    if (hits.length) found[mod] = hits;
  }
  return found;
}

// A folder of one link per tracked file of the mod, the way the installer links it. Returns a line that names
// the mod and the first line of the output, or undefined when herdr-app accepts it.
function linkedModFailure(home, mod) {
  const folder = join(home, "mods", mod);
  for (const path of trackedFiles().filter((file) => file.startsWith(`mods/${mod}/`))) {
    const target = join(folder, path.slice(`mods/${mod}/`.length));
    mkdirSync(dirname(target), { recursive: true });
    symlinkSync(join(ROOT, path), target);
  }
  const { ok, output } = herdrAppCheck(folder);
  return ok ? undefined : `mod ${mod}: ${output.split("\n")[0]}`;
}

test("tracks exactly the right layout and the two clones under layouts/ and mods/", () => {
  assert.deepEqual(trackedFiles(), [...EXPECTED_FILES].sort());
});

test("ignores the files herdr-app generates in each clone", () => {
  for (const mod of MODS) {
    for (const name of ["jsconfig.json", "herdr.d.ts", "gpui-kit.d.ts"]) {
      assert.equal(git("check-ignore", "-q", `mods/${mod}/${name}`).status, 0, `mods/${mod}/${name}`);
    }
  }
});

test("no mod holds a path import", () => {
  const found = pathImports(join(ROOT, "mods"));

  assert.deepEqual(found, {}, JSON.stringify(found));
});

test("the path import scan names a mod with a path import", () => {
  const root = mkdtempSync(join(process.env.TMPDIR ?? "/tmp", "herdr-app-mods"));
  try {
    mkdirSync(join(root, "helper-user"));
    writeFileSync(join(root, "helper-user/main.js"), 'import { x } from "./helper.js";\n');

    assert.deepEqual(pathImports(root), { "helper-user": ["main.js imports ./helper.js"] });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the path import scan passes over a stray file beside the mod folders", () => {
  const root = mkdtempSync(join(process.env.TMPDIR ?? "/tmp", "herdr-app-mods"));
  try {
    mkdirSync(join(root, "plain"));
    writeFileSync(join(root, "plain/main.js"), 'import { theme } from "herdr";\n');
    writeFileSync(join(root, ".DS_Store"), "");

    assert.deepEqual(pathImports(root), {});
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("herdr-app loads every mod through per-file links", { skip: unlessHerdrApp }, () => {
  const home = mkdtempSync("/tmp/hal");
  try {
    const failures = MODS.map((mod) => linkedModFailure(home, mod)).filter(Boolean);

    assert.deepEqual(failures, [], failures.join("\n"));
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("the package version has a changelog section", () => {
  const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const changelog = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");

  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.ok(new RegExp(`^## ${version.replaceAll(".", "\\.")}\\b`, "m").test(changelog), `CHANGELOG.md has no ## ${version}`);
});

test("package-lock.json carries the package version twice", () => {
  const { version } = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  const lock = JSON.parse(readFileSync(join(ROOT, "package-lock.json"), "utf8"));

  assert.deepEqual([lock.version, lock.packages[""].version], [version, version]);
});
