import { Shell } from "./shell.js";
import { Snapshot } from "./snapshot.js";
import { all } from "./rules.js";

const ruleOf = (item) => item.slice(0, item.indexOf(":"));

const surface = (snapshot) => new Set(all().flatMap((rule) => [...rule.extract(snapshot)].map((name) => `${rule.id}:${name}`)));

/** The outcome of the check: whether it passed and the lines to print, failures first, then each override. */
export class Verdict {
  #failures;
  #usedOverrides;

  constructor(failures, usedOverrides) {
    this.#failures = failures;
    this.#usedOverrides = usedOverrides;
  }

  /** @type {boolean} */
  get passed() {
    return this.#failures.length === 0;
  }

  /** @type {string[]} */
  get lines() {
    return [...this.#failures, ...this.#usedOverrides];
  }
}

/** What a pull request removed from the public surface. Generic: it asks each rule of Rules.all for names. */
export class SurfaceChange {
  /** @type {(args: { base: string, head: string, root?: string }) => SurfaceChange} */
  static between({ base, head, root = process.cwd() }) {
    const runner = new Shell(root);
    const fork = runner.call(["git", "merge-base", base, head]).trim();
    const [atFork, atHead, atBase] = [fork, head, base].map((ref) => surface(Snapshot.at(ref, { runner })));
    return new SurfaceChange(atFork, atHead, atBase);
  }

  #removed;

  constructor(forkSurface, headSurface, baseSurface) {
    this.#removed = [...forkSurface].filter((item) => !headSurface.has(item) && baseSurface.has(item)).sort();
  }

  /** Sorted "rule:name" items present at the fork point and on base, gone at head. @type {string[]} */
  get removed() {
    return this.#removed;
  }

  /** @type {(level: import("./level.js").Level, options?: { overrides?: Record<string, string> }) => Verdict} */
  check(level, { overrides = {} } = {}) {
    if (level.isMajor || this.#removed.length === 0) return new Verdict([], []);
    const uncovered = this.#removed.filter((item) => !Object.hasOwn(overrides, ruleOf(item)));
    return new Verdict(this.#failures(level, uncovered), this.#used(overrides));
  }

  #failures(level, uncovered) {
    return uncovered.map((item) => `${item} was removed or renamed, which needs level: major (this is ${level})`);
  }

  #used(overrides) {
    const rules = new Set(this.#removed.map(ruleOf));
    return Object.entries(overrides).filter(([rule]) => rules.has(rule)).map(([rule, reason]) => `override ${rule}: ${reason}`);
  }
}
