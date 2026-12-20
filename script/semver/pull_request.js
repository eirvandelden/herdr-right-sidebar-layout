import { join } from "node:path";
import { Invalid } from "./errors.js";
import { Fragment } from "./fragment.js";
import { Level } from "./level.js";
import { Shell } from "./shell.js";
import { SurfaceChange, Verdict } from "./surface_change.js";

const FRAGMENTS = "changelog.d";

/** What a pull request declares: the fragments it adds, and what that means for its surface check. */
export class PullRequest {
  #base;
  #head;
  #root;
  #runner;

  /** @type {(args: { base: string, head: string, root?: string }) => PullRequest} */
  constructor({ base, head, root = process.cwd() }) {
    this.#base = base;
    this.#head = head;
    this.#root = root;
    this.#runner = new Shell(root);
  }

  /** @type {() => Verdict} */
  verdict() {
    const problems = this.#foreignChanges();
    if (problems.length) return new Verdict(problems, []);
    try {
      const fragments = this.#changed("A").map((path) => Fragment.read(join(this.#root, path)));
      const level = Level.max(fragments.map((fragment) => fragment.level)) ?? Level.parse("patch");
      const overrides = Object.assign({}, ...fragments.map((fragment) => fragment.overrides));
      return SurfaceChange.between({ base: this.#base, head: this.#head, root: this.#root }).check(level, { overrides });
    } catch (error) {
      if (error instanceof Invalid) return new Verdict([error.message], []);
      throw error;
    }
  }

  #foreignChanges() {
    return this.#changed("MDR").map((path) => `${path}: a pull request may add a fragment, never edit or delete one`);
  }

  #changed(filter) {
    const output = this.#runner.call(["git", "diff", "--name-only", `--diff-filter=${filter}`, `${this.#base}...${this.#head}`, "--", FRAGMENTS]);
    return output.split("\n").filter((path) => path.endsWith(".md") && path !== `${FRAGMENTS}/README.md`);
  }
}
