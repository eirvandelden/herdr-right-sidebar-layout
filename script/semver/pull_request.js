import { Invalid } from "./errors.js";
import { Fragment } from "./fragment.js";
import { Level } from "./level.js";
import { Shell } from "./shell.js";
import { Snapshot } from "./snapshot.js";
import { SurfaceChange, Verdict } from "./surface_change.js";

const FRAGMENTS = "changelog.d";
const README = `${FRAGMENTS}/README.md`;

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
    const problems = [...this.#foreignChanges(), ...this.#strayFiles()];
    if (problems.length) return new Verdict(problems, []);
    try {
      const head = Snapshot.at(this.#head, { runner: this.#runner });
      const fragments = this.#fragments("A").map((path) => Fragment.parse(head.read(path), path));
      const level = Level.max(fragments.map((fragment) => fragment.level)) ?? Level.parse("patch");
      const overrides = Object.assign({}, ...fragments.map((fragment) => fragment.overrides));
      return SurfaceChange.between({ base: this.#base, head: this.#head, root: this.#root }).check(level, { overrides });
    } catch (error) {
      if (error instanceof Invalid) return new Verdict([error.message], []);
      throw error;
    }
  }

  // Every change but an add (a lowercase filter letter excludes): an edit, delete, type change or copy.
  #foreignChanges() {
    return this.#fragments("a").map((path) => `${path}: a pull request may add a fragment, never edit or delete one`);
  }

  // A file the release would never read, so its text would never ship and it would never be deleted.
  #strayFiles() {
    return this.#changed("A")
      .filter((path) => path !== README && !path.endsWith(".md"))
      .map((path) => `${path}: a fragment is a .md file; the release reads nothing else in ${FRAGMENTS}/`);
  }

  #fragments(filter) {
    return this.#changed(filter).filter((path) => path.endsWith(".md") && path !== README);
  }

  #changed(filter) {
    const output = this.#runner.call(["git", "-c", "core.quotePath=false", "diff", "--name-only", "--no-renames", `--diff-filter=${filter}`, `${this.#base}...${this.#head}`, "--", FRAGMENTS]);
    return output.split("\n").filter(Boolean);
  }
}
