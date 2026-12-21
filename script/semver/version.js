const PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;

/** A semantic version that knows how to bump itself. */
export class Version {
  /** @type {(text: unknown) => Version} throws RangeError */
  static parse(text) {
    const match = PATTERN.exec(String(text));
    if (!match) throw new RangeError(`not a version: ${JSON.stringify(text)}`);
    return new Version(...match.slice(1).map(Number));
  }

  /** @type {(versions: Version[]) => Version | undefined} */
  static max(versions) {
    return versions.reduce((top, each) => (top === undefined || each.compareTo(top) > 0 ? each : top), undefined);
  }

  #parts;

  constructor(major, minor, patch) {
    this.#parts = [major, minor, patch];
  }

  /** @type {(level: import("./level.js").Level) => Version} */
  bump(level) {
    const [major, minor, patch] = this.#parts;
    if (level.isMajor) return new Version(major + 1, 0, 0);
    if (String(level) === "minor") return new Version(major, minor + 1, 0);
    return new Version(major, minor, patch + 1);
  }

  /** @type {(other: Version) => number} */
  compareTo(other) {
    const index = this.#parts.findIndex((part, at) => part !== other.#parts[at]);
    return index === -1 ? 0 : this.#parts[index] - other.#parts[index];
  }

  /** @type {() => string} */
  toString() {
    return this.#parts.join(".");
  }
}
