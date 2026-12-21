import { readFileSync } from "node:fs";
import { Invalid } from "./errors.js";
import { safeLoad } from "./front_matter.js";
import { Level } from "./level.js";
import { ids } from "./rules.js";

const SECTIONS = ["Added", "Changed", "Fixed", "Upgrading"];

// Runs a step and puts the path in front of any Invalid it throws.
function named(path, step) {
  try {
    return step();
  } catch (error) {
    if (error instanceof Invalid && !error.message.startsWith(`${path}: `)) throw new Invalid(`${path}: ${error.message}`);
    throw error;
  }
}

function split(text, path) {
  const match = /^---\n(?:([\s\S]*?)\n)?---\n?([\s\S]*)$/.exec(text);
  if (!match) throw new Invalid(`${path}: no front matter`);
  const front = named(path, () => safeLoad(match[1] ?? "")) ?? {};
  if (typeof front !== "object" || Array.isArray(front)) throw new Invalid(`${path}: the front matter is not a mapping`);
  return [front, match[2]];
}

function sectionsOf(body, path) {
  const [stray, ...rest] = body.split(/^### (.+)$/m);
  if (stray.trim() !== "") throw new Invalid(`${path}: text before the first ### heading`);
  const pairs = [];
  for (let at = 0; at < rest.length; at += 2) pairs.push([rest[at].trim(), rest[at + 1].trim()]);
  checkHeadings(pairs.map(([heading]) => heading), path);
  return Object.fromEntries(pairs);
}

function checkHeadings(headings, path) {
  if (headings.length === 0) throw new Invalid(`${path}: a fragment needs at least one section`);
  const repeated = headings.find((heading, at) => headings.indexOf(heading) !== at);
  if (repeated) throw new Invalid(`${path}: section ${repeated} appears twice`);
  const unknown = headings.find((heading) => !SECTIONS.includes(heading));
  if (unknown) throw new Invalid(`${path}: unknown section ${unknown}`);
}

/** One pull request's changelog entry. Validates itself on read. */
export class Fragment {
  /** @type {(path: string) => Fragment} throws Invalid, its message always starting with the path */
  static read(path) {
    return Fragment.parse(readFileSync(path, "utf8"), path);
  }

  /** @type {(text: string, path: string) => Fragment} throws Invalid, its message always starting with the path */
  static parse(text, path) {
    const [front, body] = split(text, path);
    const fragment = new Fragment(path, front, sectionsOf(body, path));
    fragment.validate();
    return fragment;
  }

  #path;
  #front;
  #sections;

  constructor(path, front, sections) {
    this.#path = path;
    this.#front = front;
    this.#sections = sections;
  }

  /** @type {Level} */
  get level() {
    return named(this.#path, () => Level.parse(this.#front.level));
  }

  /** @type {Record<string, string>} */
  get overrides() {
    const raw = this.#front.overrides ?? {};
    if (typeof raw !== "object" || Array.isArray(raw)) throw new Invalid(`${this.#path}: overrides must map a rule id to a reason`);
    return raw;
  }

  /** Each numbered step of the ### Upgrading section, with its indented continuation lines. @type {string[]} */
  get upgradingSteps() {
    return this.#stepsOf(this.#sections.Upgrading ?? "");
  }

  /** @type {Record<string, string>} */
  get sections() {
    return this.#sections;
  }

  /** @type {string} */
  get path() {
    return this.#path;
  }

  /** @type {() => void} throws Invalid */
  validate() {
    this.#validateUpgrading(this.level);
    this.#validateOverrides();
  }

  #validateUpgrading(level) {
    if (level.isMajor) {
      if (this.upgradingSteps.length === 0) throw new Invalid(`${this.#path}: a major fragment needs numbered ### Upgrading steps`);
    } else if ("Upgrading" in this.#sections) {
      throw new Invalid(`${this.#path}: ### Upgrading belongs to a major fragment`);
    }
  }

  #validateOverrides() {
    for (const [rule, reason] of Object.entries(this.overrides)) {
      if (!ids().includes(rule)) throw new Invalid(`${this.#path}: unknown rule id ${rule}`);
      if (typeof reason !== "string" || reason.trim() === "") throw new Invalid(`${this.#path}: override ${rule} has no reason`);
    }
  }

  #stepsOf(text) {
    const groups = [];
    for (const line of text.split("\n").filter((each) => each.trim() !== "")) {
      if (/^\d+\. /.test(line) || groups.length === 0) groups.push([line]);
      else groups.at(-1).push(line);
    }
    return groups.map((group) => this.#stepFrom(group));
  }

  #stepFrom([head, ...continuation]) {
    if (!/^\d+\. \S/.test(head) || !continuation.every((line) => /^ {2,}\S/.test(line))) {
      throw new Invalid(`${this.#path}: ### Upgrading holds a line that is not a numbered step or its indented continuation`);
    }
    return [head.replace(/^\d+\. /, ""), ...continuation].join("\n");
  }
}
