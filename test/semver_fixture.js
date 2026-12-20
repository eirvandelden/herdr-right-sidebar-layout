// A temporary repository with a bare `origin` and a work clone, real git, no global or system git config,
// and fake `gh` and `npm` tools. Not a `.test.js` file, so `node --test` does not run it.
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Shell } from "../script/semver/shell.js";

// git sets GIT_DIR and friends while it runs a hook such as pre-push. The tool under test starts git from this
// process, so it must not inherit them: they would point every fixture command at the real repository.
for (const name of Object.keys(process.env)) if (name.startsWith("GIT_")) delete process.env[name];

const GIT_ENV = { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };

/** @type {(...parts: string[]) => string} */
function lines(...parts) {
  return parts.join("\n") + "\n";
}

/** @type {(version: string) => string} */
export function packageJson(version) {
  return JSON.stringify({ name: "fixture", version, private: true }, null, 2) + "\n";
}

/** @type {(version: string) => string} */
export function packageLock(version) {
  const data = { name: "fixture", version, lockfileVersion: 3, requires: true, packages: { "": { name: "fixture", version } } };
  return JSON.stringify(data, null, 2) + "\n";
}

/** @type {(...sections: string[]) => string} */
export function changelog(...sections) {
  return lines("# Changelog", "", "Intro.", "") + sections.join("\n");
}

/** @type {(level: string, body?: string, front?: string) => string} */
export function fragment(level, body = "### Changed\n\n- A change.", front = "") {
  return `---\nlevel: ${level}\n${front}---\n\n${body}\n`;
}

// The runner Repository gets: real git in the work clone, a recording fake for gh.
class FixtureRunner {
  constructor(fixture) {
    this.fixture = fixture;
    this.shell = new Shell(fixture.work, { env: fixture.env });
    this.calls = [];
    this.before = undefined; // a function called with each command before it runs
  }

  call(command) {
    this.calls.push(command);
    this.before?.(command);
    if (command[0] === "gh") return this.fixture.gh(command.slice(1));
    return this.shell.call(command);
  }
}

export class Fixture {
  /** @type {(options?: { version?: string }) => Fixture} */
  static create({ version = "1.0.0" } = {}) {
    const fixture = new Fixture();
    fixture.start(version);
    return fixture;
  }

  constructor() {
    this.dir = mkdtempSync(join(tmpdir(), "semver-fixture-"));
    this.origin = join(this.dir, "origin.git");
    this.work = join(this.dir, "work");
    this.bin = join(this.dir, "bin");
    this.releases = [];
    this.releaseCalls = [];
    this.clock = 1_767_225_600; // 2026-01-01T00:00:00Z
    this.env = { ...process.env, ...GIT_ENV, GIT_TERMINAL_PROMPT: "0" };
  }

  start(version) {
    mkdirSync(this.work);
    this.run(this.dir, "git", "init", "-q", "--bare", "-b", "main", this.origin);
    this.run(this.work, "git", "init", "-q", "-b", "main");
    for (const [key, value] of [["user.name", "Fixture"], ["user.email", "fixture@example.com"], ["commit.gpgsign", "false"], ["tag.gpgsign", "false"], ["core.hooksPath", "/dev/null"]]) {
      this.git("config", key, value);
    }
    this.git("remote", "add", "origin", this.origin);
    this.write("package.json", packageJson(version));
    this.write("package-lock.json", packageLock(version));
    this.write("CHANGELOG.md", changelog(`## ${version} - 2026-01-01\n\n### Added\n\n- First.\n`));
    this.write("layouts/right.json", JSON.stringify({ options: { sheet_margin: { choices: [{ value: "4" }, { value: "8" }] }, pane_gaps: { choices: [{ value: "off" }] } } }, null, 2) + "\n");
    this.write("mods/tabs-right/main.js", "export {};\n");
    this.write("mods/pane-right/main.js", "export {};\n");
    this.commit("Initial commit");
    this.git("push", "-q", "origin", "main");
    this.git("fetch", "-q", "origin");
  }

  run(cwd, program, ...args) {
    const result = spawnSync(program, args, { cwd, env: this.env, encoding: "utf8" });
    if (result.status !== 0) throw new Error(`${program} ${args.join(" ")} failed: ${result.stderr}${result.stdout}`);
    return result.stdout;
  }

  git(...args) {
    return this.run(this.work, "git", ...args);
  }

  gitIn(cwd, ...args) {
    return this.run(cwd, "git", ...args);
  }

  write(path, text) {
    const full = join(this.work, path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, text);
  }

  read(path) {
    return readFileSync(join(this.work, path), "utf8");
  }

  /** Commits everything with a strictly later commit time, so ordering by time is deterministic. */
  commit(message, files = {}) {
    for (const [path, text] of Object.entries(files)) this.write(path, text);
    this.clock += 60;
    const date = `${this.clock} +0000`;
    this.env.GIT_AUTHOR_DATE = date;
    this.env.GIT_COMMITTER_DATE = date;
    this.git("add", "-A");
    this.git("commit", "-q", "--allow-empty", "-m", message);
  }

  /** Lands a commit on origin's main the way another pull request merging would. */
  land(message, files = {}) {
    this.commit(message, files);
    this.git("push", "-q", "origin", "main");
  }

  /** Lands a commit on origin's main from a second clone, leaving the work clone behind. */
  landElsewhere(message, files = {}) {
    const other = join(this.dir, `other-${this.clock}`);
    this.run(this.dir, "git", "clone", "-q", this.origin, other);
    for (const [key, value] of [["user.name", "Other"], ["user.email", "other@example.com"], ["commit.gpgsign", "false"], ["core.hooksPath", "/dev/null"]]) {
      this.gitIn(other, "config", key, value);
    }
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(join(other, path, ".."), { recursive: true });
      writeFileSync(join(other, path), text);
    }
    this.clock += 60;
    const date = `${this.clock} +0000`;
    this.env.GIT_AUTHOR_DATE = date;
    this.env.GIT_COMMITTER_DATE = date;
    this.gitIn(other, "add", "-A");
    this.gitIn(other, "commit", "-q", "--allow-empty", "-m", message);
    this.gitIn(other, "push", "-q", "origin", "main");
  }

  originLog() {
    return this.gitIn(this.origin, "log", "--format=%s", "main").trim().split("\n");
  }

  originTags() {
    return this.gitIn(this.origin, "tag", "--list").trim().split("\n").filter(Boolean);
  }

  originFile(path, ref = "main") {
    return this.gitIn(this.origin, "show", `${ref}:${path}`);
  }

  originFiles(ref = "main") {
    return this.gitIn(this.origin, "ls-tree", "-r", "--name-only", ref).trim().split("\n");
  }

  /** The fake gh the FixtureRunner uses: `release list` and `release create`. */
  gh(args) {
    if (args[0] === "release" && args[1] === "list") return this.releases.map((tag) => `${tag}\n`).join("");
    if (args[0] === "release" && args[1] === "create") {
      const tag = args[2];
      this.releaseCalls.push({ tag, notes: args[args.indexOf("--notes") + 1], args });
      this.releases.push(tag);
      return "";
    }
    throw new Error(`unexpected gh ${args.join(" ")}`);
  }

  runner() {
    return new FixtureRunner(this);
  }

  /** Executables for the bin tests: fake `gh` and `npm` that log to files in the fixture folder. */
  installFakeTools({ npmStatus = 0, npmExtra = "" } = {}) {
    mkdirSync(this.bin, { recursive: true });
    const log = (name) => join(this.dir, name);
    writeFileSync(log("releases.txt"), this.releases.map((tag) => `${tag}\n`).join(""));
    const tools = {
      gh: lines(
        "#!/bin/sh",
        'if [ "$1 $2" = "release list" ]; then cat "$FAKE_DIR/releases.txt"; exit 0; fi',
        'if [ "$1 $2" = "release create" ]; then echo "$3" >> "$FAKE_DIR/releases.txt"; echo "$@" >> "$FAKE_DIR/gh.log"; exit 0; fi',
        'echo "unexpected gh $@" >&2; exit 1',
      ),
      npm: lines(
        "#!/bin/sh",
        'echo "$@" >> "$FAKE_DIR/npm.log"',
        'env > "$FAKE_DIR/npm.env"',
        npmExtra,
        `exit ${npmStatus}`,
      ),
    };
    for (const [name, text] of Object.entries(tools)) {
      writeFileSync(join(this.bin, name), text);
      chmodSync(join(this.bin, name), 0o755);
    }
    this.env = { ...this.env, PATH: `${this.bin}:${process.env.PATH}`, FAKE_DIR: this.dir };
  }

  fakeLog(name) {
    const path = join(this.dir, name);
    return existsSync(path) ? readFileSync(path, "utf8") : "";
  }

  cleanup() {
    rmSync(this.dir, { recursive: true, force: true });
  }
}
