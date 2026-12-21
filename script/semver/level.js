import { Invalid } from "./errors.js";

const NAMES = ["patch", "minor", "major"];

/** One of patch, minor or major. Ranked, so the highest one wins. */
export class Level {
  /** @type {(name: unknown) => Level} throws Invalid */
  static parse(name) {
    if (!NAMES.includes(name)) throw new Invalid(`unknown level ${JSON.stringify(name)}`);
    return new Level(name);
  }

  /** @type {(levels: Level[]) => Level | undefined} */
  static max(levels) {
    return levels.reduce((top, each) => (top === undefined || each.compareTo(top) > 0 ? each : top), undefined);
  }

  #name;

  constructor(name) {
    this.#name = name;
  }

  /** @type {(other: Level) => number} */
  compareTo(other) {
    return NAMES.indexOf(this.#name) - NAMES.indexOf(other.#name);
  }

  /** @type {boolean} */
  get isMajor() {
    return this.#name === "major";
  }

  /** @type {() => string} */
  toString() {
    return this.#name;
  }
}
