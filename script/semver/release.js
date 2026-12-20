import { Level } from "./level.js";

const ORDER = ["Added", "Changed", "Fixed"];

/** The next version and its notes. Pure: no git, no clock. */
export class Release {
  /** @type {(args: { latest: import("./version.js").Version, fragments: import("./fragment.js").Fragment[], date: Date }) => Release} */
  static plan({ latest, fragments, date }) {
    const level = Level.max(fragments.map((fragment) => fragment.level)) ?? Level.parse("patch");
    return new Release(latest.bump(level), fragments, date);
  }

  #version;
  #fragments;
  #date;

  constructor(version, fragments, date) {
    this.#version = version;
    this.#fragments = fragments;
    this.#date = date;
  }

  /** @type {import("./version.js").Version} */
  get version() {
    return this.#version;
  }

  /** "## X.Y.Z - YYYY-MM-DD" (UTC day), then Added, Changed, Fixed, numbered Upgrading. @type {string} */
  get notes() {
    const day = this.#date.toISOString().slice(0, 10);
    return [`## ${this.#version} - ${day}`, ...this.#bulleted(), this.#upgrading()].filter(Boolean).join("\n\n") + "\n";
  }

  /** @type {string[]} */
  get consumed() {
    return this.#fragments.map((fragment) => fragment.path);
  }

  #bulleted() {
    return ORDER.flatMap((heading) => {
      const texts = this.#fragments.map((fragment) => fragment.sections[heading]).filter(Boolean);
      return texts.length ? [`### ${heading}\n\n${texts.join("\n")}`] : [];
    });
  }

  #upgrading() {
    const steps = this.#fragments.flatMap((fragment) => fragment.upgradingSteps);
    if (steps.length === 0) return null;
    return "### Upgrading\n\n" + steps.map((step, index) => `${index + 1}. ${step}`).join("\n");
  }
}
