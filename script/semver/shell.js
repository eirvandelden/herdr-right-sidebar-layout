import { spawnSync } from "node:child_process";
import { Failed } from "./errors.js";

/** Runs a command in a directory and returns its output; throws Failed with the output when it fails. */
export class Shell {
  #root;
  #env;

  /** @type {(root?: string, options?: { env?: Record<string, string> }) => Shell} */
  constructor(root = process.cwd(), { env = process.env } = {}) {
    this.#root = root;
    this.#env = env;
  }

  /** @type {(command: string[]) => string} */
  call(command) {
    const [program, ...args] = command;
    const result = spawnSync(program, args, { cwd: this.#root, env: this.#env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (result.error) throw new Failed(`${command.join(" ")} failed: ${result.error.message}`);
    if (result.status !== 0) throw new Failed(`${command.join(" ")} failed: ${result.stderr}${result.stdout}`);
    return result.stdout;
  }
}
