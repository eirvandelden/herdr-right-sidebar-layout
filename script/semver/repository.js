import { readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { Failed } from "./errors.js";
import { Fragment } from "./fragment.js";
import { Release } from "./release.js";
import { Shell } from "./shell.js";
import * as stamp from "./stamp.js";
import { Version } from "./version.js";

const ATTEMPTS = 3;
const TAGS = "[0-9]*.[0-9]*.[0-9]*";
const RELEASE_SUBJECT = /^Release (\d+\.\d+\.\d+)$/;
const FRAGMENTS = "changelog.d";
const NO_HOOKS = "core.hooksPath=/dev/null";
const SECRET = /^(GH_TOKEN|GITHUB_TOKEN|GIT_CONFIG_.*)$/;

const lines = (text) => text.split("\n").map((line) => line.trim()).filter(Boolean);

function parse(text) {
  try {
    return Version.parse(text);
  } catch (error) {
    if (error instanceof RangeError) return undefined;
    throw error;
  }
}

const environmentWithoutToken = (env) => Object.fromEntries(Object.entries(env).filter(([name]) => !SECRET.test(name)));

/** The checkout the run works in. Owns every git, gh and check call. */
export class Repository {
  #root;
  #branch;
  #runner;
  #checks;
  #clock;
  #lastRefusal = "";

  /**
   * `env` is the environment the checks start from; they run without the write token.
   * @type {(options?: { root?: string, branch?: string, runner?: { call(command: string[]): string }, clock?: () => Date, env?: Record<string, string> }) => Repository}
   */
  constructor({ root = process.cwd(), branch = "main", runner = new Shell(root), clock = () => new Date(), env = process.env } = {}) {
    this.#root = root;
    this.#branch = branch;
    this.#runner = runner;
    this.#checks = new Shell(root, { env: environmentWithoutToken(env) });
    this.#clock = clock;
  }

  /** @type {() => boolean} */
  isUnreleased() {
    const last = this.#releasePoints().at(-1);
    return last ? Number(this.#git("rev-list", "--count", `${last[0]}..HEAD`)) > 0 : true;
  }

  /** @type {() => Version} */
  latestVersion() {
    const current = stamp.versionIn(readFileSync(join(this.#root, stamp.VERSION_PATH), "utf8"));
    return Version.max([current, ...lines(this.#git("tag", "--list", TAGS))].map(parse).filter(Boolean));
  }

  /** @type {() => Fragment[]} */
  fragments() {
    return this.#fragmentPaths().map((path) => Fragment.read(join(this.#root, path)));
  }

  /** The released version, or undefined when nothing needed a release. @type {() => Version | undefined} */
  publish() {
    for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
      this.#refresh();
      this.reconcile();
      if (!this.isUnreleased()) return undefined;
      const version = this.#attempt();
      if (version) return this.#released(version);
    }
    throw new Failed(`the release push was rejected ${ATTEMPTS} times; the last refusal: ${this.#lastRefusal}`);
  }

  /** Gives each release commit after the newest published one its missing tag and GitHub Release, oldest first. @type {() => void} */
  reconcile() {
    const points = this.#releasePoints();
    const released = this.#published();
    const newest = points.findLastIndex(([, version]) => released.includes(version.toString()));
    points.slice(newest + 1).forEach(([sha, version]) => this.#repair(sha, version));
  }

  #git(...args) {
    return this.#runner.call(["git", "-c", NO_HOOKS, ...args]);
  }

  // Oldest first: [sha, Version] of every release commit.
  #releasePoints() {
    return this.#git("log", "--reverse", "--format=%H%x09%s")
      .split("\n")
      .flatMap((line) => {
        const [sha, subject] = line.split("\t");
        const match = RELEASE_SUBJECT.exec(subject ?? "");
        return match ? [[sha, Version.parse(match[1])]] : [];
      });
  }

  #fragmentPaths() {
    const listed = lines(this.#git("ls-files", FRAGMENTS)).filter((path) => path.endsWith(".md") && path !== `${FRAGMENTS}/README.md`);
    return listed
      .map((path) => [this.#addedAt(path), path])
      .sort((left, right) => left[0] - right[0] || (left[1] < right[1] ? -1 : 1))
      .map(([, path]) => path);
  }

  #addedAt(path) {
    return Number(lines(this.#git("log", "--diff-filter=A", "--format=%ct", "--", path)).at(-1) ?? 0);
  }

  #refresh() {
    this.#git("fetch", "origin", this.#branch, "--tags");
    this.#git("reset", "--hard", `origin/${this.#branch}`);
  }

  #published() {
    return lines(this.#runner.call(["gh", "release", "list", "--limit", "200", "--json", "tagName", "--jq", ".[].tagName"]));
  }

  // The commit a remote tag points at: the peeled line of an annotated tag, else the plain one.
  #remoteCommit(tag) {
    const found = lines(this.#git("ls-remote", "--tags", "origin", `refs/tags/${tag}`, `refs/tags/${tag}^{}`)).map((line) => line.split(/\s+/));
    const entry = found.find(([, ref]) => ref.endsWith("^{}")) ?? found[0];
    return entry?.[0];
  }

  #repair(sha, version) {
    const tag = version.toString();
    const remote = this.#remoteCommit(tag);
    if (remote && remote !== sha) throw new Failed(`tag ${tag} points at ${remote}, not ${sha}`);
    if (!remote) {
      this.#git("update-ref", `refs/tags/${tag}`, sha);
      this.#git("push", "origin", `refs/tags/${tag}`);
    }
    this.#createRelease(tag, sha);
  }

  #createRelease(tag, sha) {
    const notes = this.#section(this.#git("show", `${sha}:${stamp.CHANGELOG_PATH}`), tag);
    this.#runner.call(["gh", "release", "create", tag, "--verify-tag", "--title", tag, "--notes", notes]);
  }

  #section(changelog, version) {
    const escaped = version.replaceAll(".", "\\.");
    const pattern = new RegExp(`^## ${escaped} - [\\s\\S]*?(?=^## |(?![\\s\\S]))`, "m");
    return (pattern.exec(changelog)?.[0] ?? "").trim();
  }

  #attempt() {
    try {
      const release = Release.plan({ latest: this.latestVersion(), fragments: this.fragments(), date: this.#clock() });
      this.#commit(release);
      return this.#isPushed(release.version) ? release.version : this.#rollback();
    } catch (error) {
      this.#rollback();
      throw error;
    }
  }

  #commit(release) {
    const tag = release.version.toString();
    if (this.#git("tag", "--list", tag).trim() !== "") throw new Failed(`tag ${tag} already exists`);
    const consumed = this.#consumed(release);
    if (consumed.length) this.#git("rm", "-q", "--", ...consumed);
    this.#stampFiles(release);
    this.#check();
    this.#git("add", ...stamp.PATHS);
    this.#git("commit", "-q", "-m", `Release ${tag}`, "-m", "[skip ci]");
    this.#verifyCommit(release);
  }

  // The fragment paths relative to the checkout, as git names them.
  #consumed(release) {
    return release.consumed.map((path) => relative(this.#root, path));
  }

  #stampFiles(release) {
    stamp.VERSION_PATHS.forEach((path) => this.#write(path, (source) => stamp.versionSource(source, release.version)));
    this.#write(stamp.CHANGELOG_PATH, (text) => stamp.changelogText(text, release));
  }

  #write(path, change) {
    const full = join(this.#root, path);
    writeFileSync(full, change(readFileSync(full, "utf8")));
  }

  // The checks run third-party code, so they run without the write token.
  #check() {
    for (const command of stamp.CHECKS) {
      try {
        this.#checks.call(command);
      } catch (error) {
        throw new Failed(`${command.join(" ")} failed, so nothing is released: ${error.message}`);
      }
    }
  }

  #verifyCommit(release) {
    const changed = lines(this.#git("diff-tree", "--no-commit-id", "--name-only", "-r", "HEAD"));
    const stray = changed.filter((path) => !stamp.PATHS.includes(path) && !this.#consumed(release).includes(path));
    if (stray.length) throw new Failed(`the release commit would hold ${stray.join(", ")}`);
  }

  #isPushed(version) {
    try {
      this.#git("update-ref", `refs/tags/${version}`, "HEAD");
      this.#git("push", "--atomic", "origin", `HEAD:refs/heads/${this.#branch}`, `refs/tags/${version}`);
      return true;
    } catch (error) {
      if (!(error instanceof Failed)) throw error;
      this.#lastRefusal = error.message;
      return false;
    }
  }

  // Deletes the local tags origin does not hold, and drops the unpushed commit.
  #rollback() {
    const remote = new Set(lines(this.#git("ls-remote", "--tags", "origin")).map((line) => line.split(/\s+/)[1]));
    lines(this.#git("tag", "--list", TAGS))
      .filter((tag) => !remote.has(`refs/tags/${tag}`))
      .forEach((tag) => this.#git("tag", "-d", tag));
    this.#git("reset", "--hard", `origin/${this.#branch}`);
    return undefined;
  }

  #released(version) {
    this.#createRelease(version.toString(), this.#git("rev-parse", "HEAD").trim());
    return version;
  }
}
