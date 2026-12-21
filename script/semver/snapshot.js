import { Shell } from "./shell.js";

/** A read-only view of the tree at one git ref: the input of every surface rule. */
export class Snapshot {
  /** @type {(ref: string, options?: { runner?: Shell }) => Snapshot} */
  static at(ref, { runner = new Shell() } = {}) {
    return new Snapshot(ref, runner);
  }

  #ref;
  #runner;
  #paths;

  constructor(ref, runner) {
    this.#ref = ref;
    this.#runner = runner;
  }

  /** @type {string[]} */
  get paths() {
    this.#paths ??= this.#runner.call(["git", "-c", "core.quotePath=false", "ls-tree", "-r", "--name-only", this.#ref]).split("\n").filter(Boolean);
    return this.#paths;
  }

  /** @type {(path: string) => string} "" when the path is absent */
  read(path) {
    return this.paths.includes(path) ? this.#runner.call(["git", "show", `${this.#ref}:${path}`]) : "";
  }
}
