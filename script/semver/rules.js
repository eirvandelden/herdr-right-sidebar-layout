// Repository-specific: the public-surface rules of this repository. Each rule names what an install depends on.

/** @typedef {{ id: string, extract: (snapshot: import("./snapshot.js").Snapshot) => Set<string> }} Rule */

const LAYOUT = /^layouts\/([^/]+)\.json$/;
const MOD = /^mods\/([^/]+)\//;

const layoutNames = (snapshot) => snapshot.paths.flatMap((path) => LAYOUT.exec(path)?.slice(1) ?? []);

// [layout name, option key, option] for each top-level option of each layout. A JSON file that does not parse throws.
function options(snapshot) {
  return layoutNames(snapshot).flatMap((name) => {
    const found = JSON.parse(snapshot.read(`layouts/${name}.json`)).options ?? {};
    return Object.entries(found).map(([key, option]) => [name, key, option]);
  });
}

/** @type {Rule[]} */
const RULES = [
  { id: "layout", extract: (snapshot) => new Set(layoutNames(snapshot)) },
  { id: "mod", extract: (snapshot) => new Set(snapshot.paths.flatMap((path) => MOD.exec(path)?.slice(1) ?? [])) },
  { id: "option", extract: (snapshot) => new Set(options(snapshot).map(([name, key]) => `${name}.${key}`)) },
  {
    id: "choice",
    extract: (snapshot) =>
      new Set(options(snapshot).flatMap(([name, key, option]) => (option.choices ?? []).map((choice) => `${name}.${key}=${choice.value}`))),
  },
];

/** @type {() => Rule[]} layout, mod, option, choice */
export function all() {
  return RULES;
}

/** @type {() => string[]} */
export function ids() {
  return RULES.map((rule) => rule.id);
}
