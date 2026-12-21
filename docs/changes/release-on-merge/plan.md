# Plan: Release on merge

Author: Etienne van Delden de la Haije. Status: accepted (2026-12-20). Type: feature. Delivery: autonomous. Codex: no.

## Problem

A merge to `main` changes the layout or the mods, but the version stays at `0.1.0`. Nobody can tell from a tag or a GitHub Release which state of the repository an install holds, or whether an update breaks it. A release today is a hand-made signed tag and a hand-written `CHANGELOG.md` section, so it does not happen on every merge. A pull request that removes a layout, a mod or a layout option can merge without anyone marking it as a breaking change.

## Proposed outcome

- Each merge to `main` ends as one release: a commit `Release X.Y.Z`, a tag `X.Y.Z` (no `v` prefix) and a GitHub Release `X.Y.Z` whose notes are the new `CHANGELOG.md` section. The version follows semantic versioning.
- A pull request says how big its change is in a fragment, `changelog.d/<branch-slug>.md`: `level: patch|minor|major` and the changelog text. The release takes the highest level of all pending fragments, and `patch` when there is none.
- A pull request check refuses an invalid fragment, an edit of an existing fragment, and a removal of public surface (a layout, a mod, a layout option or one of its choices) below `level: major`, unless the fragment names an override with a reason.
- The strategy is the one `eirvandelden/MVPA.css` uses (`script/semver/`, `changelog.d/`, `.github/workflows/release.yml`, `.github/workflows/surface.yml`), ported to Node.

## Affected users and systems

- Etienne, and anyone who installs the layout by clone and link: they read tags, GitHub Releases and `CHANGELOG.md`.
- Pull request authors (Etienne and agents): a pull request should add a fragment. Without one, the merge still releases a patch, and its `CHANGELOG.md` section and GitHub Release hold only the `## X.Y.Z - <date>` heading.
- GitHub Actions on `eirvandelden/herdr-right-sidebar-layout`: a new release workflow pushes to `main` with `GITHUB_TOKEN`, and a new pull request workflow runs the surface check.
- `package.json`, `package-lock.json` and `CHANGELOG.md`: only release commits change their version and release sections from now on.

## Constraints

- No new npm dependency (playbook rule 11). The tool uses Node built-ins only. Fragment front matter is parsed by a small in-repo parser for the subset that fragments use.
- Etienne approved two workflow files (playbook rule 13): `.github/workflows/release.yml` and one pull request check workflow, `.github/workflows/surface.yml`. No other deploy config.
- Tags are `X.Y.Z` with no `v` prefix. Versions follow semver.
- The version file is `package.json`. `package-lock.json` holds the root version twice (`version` and `packages[""].version`), and both stay in step with `package.json`.
- `layouts/` and `mods/` hold nothing new: an installer links every file there. `test/repository.test.js` enforces this.
- `mods/*/mod.json` and `layouts/right.json` carry `version` fields inside `cloned_from`. Those are Herdr's upstream versions and stay untouched.
- New code under `script/` is linted by `npm run lint` (`eslint .` already covers every `*.js` file outside `mods/` and `node_modules/`). No ESLint config edit.
- The repository's default workflow permission is `read`. The release job raises it to `contents: write` for itself only. `main` has no branch protection and no ruleset, so `GITHUB_TOKEN` can push the release commit.
- On a GitHub runner, the tests that need `~/.config/herdr-app` or the `herdr-app` binary skip, so `npm test` is green there.

## In scope

- A Node port of MVPA.css's `script/semver/` tool, in `script/semver/`, with its two commands: the release run and the surface check.
- `changelog.d/README.md`, which says how to write a fragment.
- `.github/workflows/release.yml` (push to `main` and `workflow_dispatch`) and `.github/workflows/surface.yml` (pull requests).
- The surface rules for this repository: `layout`, `mod`, `option`, `choice`.
- Tests for every module, the two commands and the two workflows, under `test/`.
- `CHANGELOG.md`: the release line no longer says "signed".
- `AGENTS.md`: how releases work, the fragment rule, the new commands and paths.
- This change's own fragment, `changelog.d/release-on-merge.md`, `level: patch`.

## Out of scope

- A general CI workflow that runs `npm test` and `npm run lint` on pull requests. It is independent of releasing and gets its own change (proposed slug `ci-on-pull-requests`).
- A moving major tag (such as `0` or `1`), as `eirvandelden/appkit` has. MVPA.css has none, and an install by clone can check out `X.Y.Z`.
- Signed release tags. The bot cannot sign; tags are lightweight.
- Re-releasing or retagging `0.1.0`, and any change to the existing `0.1.0` tag or GitHub Release.
- Branch protection or rulesets on `main`.
- Any change under `layouts/` or `mods/`, and the Herdr `version` fields there.
- Changes to MVPA.css or appkit.
- A `Deprecated`, `Removed` or `Security` fragment section. Sections stay `Added`, `Changed`, `Fixed`, `Upgrading`, as in MVPA.css.

## Acceptance criteria

- Merging a pull request with a `minor` fragment onto `1.0.0` releases `1.1.0`: `main` gets a commit `Release 1.1.0`, `package.json` and both `package-lock.json` versions say `1.1.0`, `CHANGELOG.md` has `## 1.1.0 - <date>` above `## 1.0.0`, the fragment is gone, tag `1.1.0` points at that commit, and GitHub Release `1.1.0` holds the section as its notes.
- Two pending fragments, `minor` and `major`, on `1.0.0` release one version, `2.0.0`, whose section lists both fragments' text under `### Added`, `### Changed`, `### Fixed`, then their `### Upgrading` steps numbered from 1.
- A merge without a fragment releases a patch: `1.0.0` becomes `1.0.1`, with a section that holds only its heading.
- A run when nothing landed since the last release commit releases nothing and prints `nothing to release`.
- A release run outside GitHub Actions refuses to start and changes nothing, so a developer cannot reset a feature branch by running it.
- A release tag that already points at its release commit counts as published, whether it is lightweight or annotated (as the hand-made `0.1.0` is).
- The first run after this change merges treats `0.1.0` (tag and `package.json`) as the latest version and releases `0.1.1`; it does not re-release `0.1.0`.
- A release commit that has no tag or no GitHub Release gets them on the next run, before anything new is released.
- A tag `X.Y.Z` that already points at another commit stops the run with an error; nothing is pushed.
- When `main` moved during the run and the push is refused, the run rolls back and tries again, at most 3 times, then fails. A fragment that landed in between joins the retried release.
- An invalid fragment on `main` stops the run: no release commit and no tag reach `origin`.
- The release job installs and runs no npm package: it runs only git, gh and Node built-ins beside the write token, and the token is never in `.git/config` or the remote URL.
- The release commit changes only `package.json`, `package-lock.json`, `CHANGELOG.md` and the fragments it used; anything else stops the run.
- A pull request whose fragment says `level: huge`, has no front matter, has text before its first `###` heading, repeats or invents a section, has `### Upgrading` below major, lacks numbered `### Upgrading` steps at major, names an unknown override rule, gives an override no reason, or uses front matter outside the supported subset fails the surface check with a message that names the file.
- A pull request that edits or deletes a fragment already on `main` fails the surface check.
- A pull request that removes the `right` layout, the `pane-right` mod, the `right.sheet_margin` option or the `right.sheet_margin=4` choice with a `minor` fragment fails the surface check and names the removed item.
- The same removal passes with `level: major`, or with an override for its rule and a reason; the check prints `override <rule>: <reason>`.
- A removal that is already on `main` (gone at the base) does not fail a later pull request.
- Adding a layout, a mod, an option or a choice passes at any level.
- The release workflow runs one release at a time and never cancels a running one, checks out `main` with full history and tags, keeps no credentials after checkout, uses only `GITHUB_TOKEN`, asks for `contents: write` only, hands the token to the release step only, and never writes it into the remote URL.
- The surface workflow only reads the repository.

## Decisions

- Port the semver tool to Node, built-ins only, no new npm package, tested with `node --test` — vendoring MVPA.css's Ruby scripts would add Ruby, rv and a second test runner to a Node repository.
- Include the surface check, with rules for this repository's public surface: the layout files under `layouts/`, the mod folders under `mods/`, and the layout options (`sheet_margin`, `pane_gaps`) — the same safety net as MVPA.css.
- Delivery: autonomous without Codex — Etienne's choice for this change.
- Etienne approved `.github/workflows/release.yml` and one pull request check workflow now (playbook rule 13) — no other deploy config.
- No `v` prefix on tags — the request says "following semver but without the v prefix".
- Do not vendor the Ruby tool unchanged, and do not leave the surface check out — rejected in the brainstorm.
- Drop npm from the release job (2026-12-21, review round 1): no `npm ci`, no `npm test`, no `npm run lint` in the release run — any process in the job can read the write token from its parent's environment (`/proc/<pid>/environ`), so a scrubbed child environment does not keep it from third-party npm code. Chosen over splitting the release into a read-only build job and a write-only push job (more workflow and tool code) and over keeping the checks and documenting the exposure. Tests run on GitHub again once `ci-on-pull-requests` lands.

## Open questions

None.

## Design

### Domain terms

Existing terms (`GLOSSARY.md`): mirror edit, program ink, sheet, sheet margin. This change uses none of their avoided words.

New terms, to write to `GLOSSARY.md` when the plan is accepted:

- **Fragment** — one pull request's changelog entry, `changelog.d/<branch-slug>.md`: front matter with a `level` and optional `overrides`, then `###` sections. Avoid: changeset.
- **Level** — `patch`, `minor` or `major`, ranked in that order. A release bumps by the highest pending fragment level, `patch` when there is none.
- **Release commit** — the bot commit `Release X.Y.Z` on `main` that stamps the version and the changelog and deletes the fragments it used. Avoid: bump commit.
- **Stamped paths** — `package.json`, `package-lock.json` and `CHANGELOG.md`; with the deleted fragments, the only paths a release commit may change.
- **Public surface** — the names an install depends on: each layout, each mod folder, each layout option and each option choice value. Written `rule:name`, such as `option:right.sheet_margin`.
- **Surface rule** — one named extractor of public surface: `layout`, `mod`, `option`, `choice`. Its id is what an override names.
- **Override** — a fragment entry `<rule id>: <reason>` that accepts a removal of that rule's public surface below `major`.
- **Reconcile** — giving each release commit that lacks its tag or GitHub Release the missing pieces, oldest first.

### Diagrams

Before: the repository has no release tooling, no `.github/` and no `changelog.d/`. A release is made by hand.

Release side:

```mermaid
classDiagram
  class Repository {
    +isUnreleased() boolean
    +latestVersion() Version
    +fragments() Fragment[]
    +publish() Version|undefined
    +reconcile() void
  }
  class Release {
    +plan(latest, fragments, date)$ Release
    +version Version
    +notes string
    +consumed string[]
  }
  class Fragment {
    +read(path)$ Fragment
    +level Level
    +overrides object
    +upgradingSteps string[]
    +sections object
    +path string
    +validate() void
  }
  class Level { +parse(name)$ Level  +max(levels)$ Level  +compareTo(other) number  +isMajor boolean }
  class Version { +parse(text)$ Version  +max(versions)$ Version  +bump(level) Version  +compareTo(other) number }
  class Stamp { <<module>> +versionIn(source) +versionSource(source, version) +changelogText(text, release) }
  class Shell { +call(command) string }
  class frontMatter { <<module>> +safeLoad(text) unknown }
  Repository --> Shell : runs git and gh through
  Repository --> Stamp : writes stamped paths with
  Repository --> Release : plans 1
  Repository --> Fragment : reads 0..*
  Release --> Fragment : consumes 0..*
  Release --> Version : bumps
  Fragment --> Level : has 1
  Fragment --> frontMatter : parses front matter with
  Version --> Level : bumps by
```

Surface side:

```mermaid
classDiagram
  class PullRequest { +verdict() Verdict }
  class SurfaceChange { +between(base, head, root)$ SurfaceChange  +removed string[]  +check(level, overrides) Verdict }
  class Verdict { +passed boolean  +lines string[] }
  class Snapshot { +at(ref, runner)$ Snapshot  +paths string[]  +read(path) string }
  class Rules { <<module>> +all() Rule[]  +ids() string[] }
  PullRequest --> Fragment : reads added 0..*
  PullRequest --> SurfaceChange : asks check
  SurfaceChange --> Snapshot : reads fork point, head, base
  SurfaceChange --> Rules : extracts names with
  SurfaceChange --> Verdict : returns
  Fragment --> Rules : validates override ids
```

A release run:

```mermaid
sequenceDiagram
  participant W as release.yml
  participant X as bin/release.js
  participant R as Repository
  participant G as git, gh (Shell)
  participant P as Release
  participant S as Stamp
  W ->> X : node script/semver/bin/release.js (GH_TOKEN in this step only)
  X ->> R : publish()
  loop at most 3 attempts
    R ->> G : fetch origin main --tags, reset --hard origin/main
    R ->> G : gh release list, git log (release commits)
    R ->> G : repair each release commit without tag or GitHub Release
    R ->> G : rev-list --count last..HEAD
    alt nothing since the last release commit
      R -->> X : undefined
    end
    R ->> G : tag --list, ls-files changelog.d, log --diff-filter=A per fragment
    R ->> P : Release.plan(latest, fragments, date)
    R ->> G : git rm consumed fragments
    R ->> S : versionSource(package.json), versionSource(package-lock.json), changelogText(CHANGELOG.md)
    R ->> G : add, commit "Release X.Y.Z" "[skip ci]", diff-tree (verify)
    R ->> G : update-ref tag, push --atomic origin HEAD:refs/heads/main refs/tags/X.Y.Z
    alt push refused or a step threw
      R ->> G : delete unpushed local tags, reset --hard origin/main
    else pushed
      R ->> G : gh release create X.Y.Z --verify-tag --title X.Y.Z --notes section
      R -->> X : Version
    end
  end
  X -->> W : "released X.Y.Z" or "nothing to release"
```

### Signatures

Each module is a port of one MVPA.css Ruby file, with the same class split and names, so a later MVPA.css change backports file by file. Signatures are JSDoc `@type` comments above each export, as `test/helpers.js` does.

```js
// script/semver/errors.js — the two error kinds of the tool. Ports Semver::Fragment::Invalid and Semver::Shell::Failed;
// a module of their own avoids a level.js <-> fragment.js import cycle.
export class Invalid extends Error {}
export class Failed extends Error {}

// script/semver/shell.js — runs a command in a directory and returns its output; throws Failed with the output when it fails.
// `env` replaces the inherited environment.
export class Shell {
  /** @type {(root?: string, options?: { env?: Record<string, string> }) => Shell} */ constructor(root = process.cwd(), options)
  /** @type {(command: string[]) => string} */ call(command)
}

// script/semver/level.js — one of patch, minor or major; ranked, so max works.
export class Level {
  /** @type {(name: unknown) => Level} throws Invalid */ static parse(name)
  /** @type {(levels: Level[]) => Level | undefined} */ static max(levels)
  /** @type {(other: Level) => number} */ compareTo(other)
  /** @type {boolean} */ get isMajor()
  /** @type {() => string} */ toString()
}

// script/semver/version.js — a semantic version that knows how to bump itself.
export class Version {
  /** @type {(text: unknown) => Version} throws RangeError */ static parse(text)
  /** @type {(versions: Version[]) => Version | undefined} */ static max(versions)
  /** @type {(level: Level) => Version} */ bump(level)
  /** @type {(other: Version) => number} */ compareTo(other)
  /** @type {() => string} */ toString()
}

// script/semver/front_matter.js — parses the YAML subset a fragment's front matter uses; refuses the rest. Stands in for YAML.safe_load.
/** @type {(text: string) => null | object | unknown[] | string | number | boolean} throws Invalid with a line number */
export function safeLoad(text)

// script/semver/fragment.js — one pull request's changelog entry; validates itself on read.
export class Fragment {
  /** @type {(path: string) => Fragment} throws Invalid, its message always starting with the path */ static read(path)
  /** @type {(text: string, path: string) => Fragment} throws Invalid, its message always starting with the path */ static parse(text, path)
  /** @type {Level} */ get level()
  /** @type {Record<string, string>} */ get overrides()
  /** @type {string[]} */ get upgradingSteps()
  /** @type {Record<string, string>} */ get sections()
  /** @type {string} */ get path()
  /** @type {() => void} throws Invalid */ validate()
}

// script/semver/release.js — the next version and its notes; pure: no git, no clock.
export class Release {
  /** @type {(args: { latest: Version, fragments: Fragment[], date: Date }) => Release} */ static plan(args)
  /** @type {Version} */ get version()
  /** @type {string} "## X.Y.Z - YYYY-MM-DD" (UTC day), then Added, Changed, Fixed, numbered Upgrading */ get notes()
  /** @type {string[]} */ get consumed()
}

// script/semver/snapshot.js — a read-only view of the tree at one git ref; the input of every surface rule.
export class Snapshot {
  /** @type {(ref: string, options?: { runner?: Shell }) => Snapshot} */ static at(ref, options)
  /** @type {string[]} */ get paths()
  /** @type {(path: string) => string} "" when the path is absent */ read(path)
}

// script/semver/surface_change.js — Verdict: the outcome of the check, failures first, then each override used.
export class Verdict {
  /** @type {boolean} */ get passed()
  /** @type {string[]} */ get lines()
}
// SurfaceChange — what a pull request removed from the public surface; generic over Rules.all().
export class SurfaceChange {
  /** @type {(args: { base: string, head: string, root?: string }) => SurfaceChange} */ static between(args)
  /** @type {string[]} sorted "rule:name" items present at the fork point and on base, gone at head */ get removed()
  /** @type {(level: Level, options?: { overrides?: Record<string, string> }) => Verdict} */ check(level, options)
}

// script/semver/pull_request.js — the fragments a pull request adds, and what they mean for its surface check.
export class PullRequest {
  /** @type {(args: { base: string, head: string, root?: string }) => PullRequest} */ constructor(args)
  /** @type {() => Verdict} */ verdict()
}

// script/semver/rules.js — repository-specific: the public-surface rules of this repository.
/** @typedef {{ id: string, extract: (snapshot: Snapshot) => Set<string> }} Rule */
/** @type {() => Rule[]} layout, mod, option, choice */ export function all()
/** @type {() => string[]} */ export function ids()
// layout: "right" for each layouts/<name>.json
// mod:    "tabs-right" for each folder directly under mods/
// option: "right.sheet_margin" for each key of the layout's top-level "options"
// choice: "right.sheet_margin=4" for each options.<key>.choices[].value

// script/semver/stamp.js — repository-specific: the files a release stamps, and how. No checks: see Decisions.
export const VERSION_PATH = "package.json";
export const VERSION_PATHS = ["package.json", "package-lock.json"];
export const CHANGELOG_PATH = "CHANGELOG.md";
export const PATHS = [...VERSION_PATHS, CHANGELOG_PATH];
/** @type {(source: string) => string} */ export function versionIn(source)
/** @type {(source: string, version: Version) => string} throws RangeError */ export function versionSource(source, version)
/** @type {(text: string, release: Release) => string} throws RangeError */ export function changelogText(text, release)

// script/semver/repository.js — the checkout a run works in; owns every git and gh call. It runs no checks.
export class Repository {
  /** @type {(options?: { root?: string, branch?: string, runner?: { call(command: string[]): string }, clock?: () => Date }) => Repository} */
  constructor(options)
  /** @type {() => boolean} */ isUnreleased()
  /** @type {() => Version} */ latestVersion()
  /** @type {() => Fragment[]} */ fragments()
  /** @type {() => Version | undefined} the released version, or undefined when nothing needed a release */ publish()
  /** @type {() => void} */ reconcile()
}

// script/semver/semver.js — re-exports every module above.

// script/semver/bin/release.js — refuses with exit 1 unless GITHUB_ACTIONS is "true"; prints "released X.Y.Z" or "nothing to release" and exits 0;
// on an error prints it to stderr and exits 1.
// script/semver/bin/surface.js <base> <head> — prints the verdict lines (nothing when there are none); exit 0 when passed, 1 otherwise, 2 on wrong arguments.
```

Port notes, kept as comments where they matter:

- `front_matter.js` accepts: a top-level block mapping of `key: value` lines; one nested block mapping under a key, indented two spaces; a one-line flow mapping `{a: "x", b: 'y'}` (the form `changelog.d/README.md` shows for `overrides`); `#` comments; an empty document (gives `null`, which `Fragment` turns into `{}`). Scalars: double-quoted with `\"` and `\\` escapes, single-quoted with `''`, plain scalars by the YAML 1.2 core schema (`null`, `~`, empty, `true`, `false`, integers, floats, else a string). Everything else throws `Invalid` with the file and line: anchors, aliases, tags, block scalars, multi-line flow collections, deeper nesting, sequences inside a mapping, tab indentation and duplicate keys. Duplicate keys are the one difference from Psych, which lets the last one win.
- `stamp.versionSource` parses the source, sets `version` (and `packages[""].version` when `packages` exists), and writes it back as `JSON.stringify(value, null, 2) + "\n"`, npm's own format. It first checks that this round trip of the unchanged source is byte-identical, and that the root versions agree; it throws otherwise, rather than reformat a file or stamp a file out of step.
- `stamp.changelogText` inserts the notes and a blank line above the first `^## <digit>` heading. It throws when any `## X.Y.Z ` heading already exists, whatever its date (MVPA.css refuses only the same date), or when there is no release heading.
- `Fragment.read` prefixes every `Invalid` it gets from `Level.parse` and `front_matter.safeLoad` with `<path>: `, so each refusal names the file. MVPA.css's `unknown level` message has no path.
- `Repository#repair` compares the release commit with the peeled remote tag (`refs/tags/X^{}`) when there is one, else the plain ref. `git ls-remote` gives the tag object for an annotated tag; MVPA.css compares that and would refuse a correct annotated tag.
- `Repository#commit` runs no checks: MVPA.css runs `rake test` and `gem build` there, but this repository's checks need npm packages, and none may run beside the write token (see Decisions).
- The workflow gives git the token through `GIT_CONFIG_COUNT`, `GIT_CONFIG_KEY_0=http.https://github.com/.extraheader` and `GIT_CONFIG_VALUE_0=AUTHORIZATION: basic <base64 of x-access-token:token>` in the release step's env (the header `actions/checkout` itself uses), not by `git remote set-url`. So the token never lands in `.git/config`. The step masks the encoded header with `::add-mask::`, as appkit does.
- `Release#notes` puts a blank line after each `###` heading, to match this repository's `CHANGELOG.md`. MVPA.css has none.
- `item.split(":", 2)` truncates in JavaScript; the port uses `item.slice(0, item.indexOf(":"))`.

Not checked: a Node repository without a type checker; the JSDoc `@type` comments document the signatures, as in `test/helpers.js`.

### Complexity

- Release run, per attempt (at most 3), with F fragments and U release commits that lack a tag or GitHub Release: about 20 + F + 4U process spawns. The `git fetch` and `git push` round trips dominate. Normally U = 0. A tip that is a release commit costs about 5 spawns and makes no commit.
- Fragment order costs F `git log --diff-filter=A` calls, each O(commits on `main`), as in MVPA.css. Fine at this repository's size.
- Surface check, with L layout files (L = 1 today): 1 `merge-base`, 1 `git diff`, and per snapshot (fork point, head, base) 1 `ls-tree` and up to 2L `git show`: about 6 + 6L spawns.
- No database; every parse is O(size of the file).

### Invariants

- A release commit changes only the stamped paths and deletes only fragments, enforced by `Repository#verifyCommit` before the push.
- The branch and its tag reach `origin` together or not at all, enforced by `git push --atomic` and `Repository#rollback`.
- `package.json` `version` equals `package-lock.json` `version` and `packages[""].version`, enforced by `stamp.versionSource` during a release and by `test/repository.test.js` on every test run.
- The package version has a `## X.Y.Z` section in `CHANGELOG.md`, enforced by `stamp.versionSource` and `stamp.changelogText`, which stamp both in one release commit, and by the existing `test/repository.test.js` test on every test run. A release never adds a second section for a version, enforced by `stamp.changelogText`.
- A published tag never moves, enforced by `Repository#repair`, which throws when the remote tag (peeled for an annotated tag) points at another commit.
- No npm package runs beside the write token, enforced by `release.yml` (no `npm` step) and `Repository` (no check calls), and pinned by `test/release_workflow.test.js` `the release job runs no npm code beside the write token` and `test/release_publish.test.js` `the release runs no npm command`.
- The release run starts only on GitHub Actions, enforced by `bin/release.js`.
- Every release commit ends with its tag and GitHub Release, oldest first, enforced by `Repository#reconcile` at the start of each attempt.
- The next version is above `package.json` and every `X.Y.Z` tag, enforced by `Repository#latestVersion` and `Version.max`.
- Nothing is released when no commit landed since the last release commit, enforced by `Repository#isUnreleased`.
- A major fragment has numbered `### Upgrading` steps and a lower level has none; an override names a known rule id and gives a reason, enforced by `Fragment#validate`.
- A pull request only adds fragments, enforced by `PullRequest#foreignChanges`, and adds no file to `changelog.d/` but `.md` fragments, enforced by `PullRequest#strayFiles`. The diff runs with `--no-renames`, so a renamed fragment shows as a deleted `.md` and an added file. The check reads each added fragment at `head` (`Snapshot#read`), never from the working tree.
- Public surface removed below `major` needs an override for its rule, enforced by `SurfaceChange#check`.
- Front matter outside the subset is refused, never guessed, enforced by `front_matter.safeLoad`.
- One release run at a time, and the write token reaches only the release step, enforced by `release.yml`.
- The generic modules (`errors`, `shell`, `level`, `version`, `front_matter`, `fragment`, `release`, `snapshot`, `surface_change`, `pull_request`, `repository`, `semver`) name nothing of this repository: none holds `herdr`, `layouts/`, `mods/`, `package.json`, `package-lock`, `CHANGELOG.md` or `npm`. Enforced by `test/release_generic_files.test.js`. `rules.js` and `stamp.js` are the only repository-specific modules.
- Nothing new sits under `layouts/` or `mods/`, enforced by the existing `test/repository.test.js` test.

### Alternatives

- **Faithful port (chosen).** One JavaScript module per Ruby file of MVPA.css, same class split and names, plus a front matter parser. Small files (each well under 100 lines), and a later MVPA.css fix backports file by file. Cost: Ruby-shaped JavaScript (getters for attribute readers, `compareTo` and `max` for `Comparable`) and about 13 small modules.
- **Smallest design (rejected).** Two modules: a pure `semver.js` (`release`, `verdict`, `notesOf`) and `repository.js` (all git, gh and npm calls, also the executable). Fewer files and one `git log` for the fragment order. Rejected: `semver.js` grows to about 200 lines with three concerns, past the ~100-line class target; the split between generic and repository-specific files is lost, so MVPA.css fixes no longer backport file by file; fragment rules get no API of their own and are tested only through `verdict`.
- **Vendor the Ruby tool (rejected in the brainstorm).** Adds Ruby, rv and a second test runner to a Node repository.

## Design decisions

These defaults were chosen without Etienne; the brainstorm left them open. Each is listed in the plan stage's report for Etienne to confirm by accepting the plan.

- A general CI workflow (`npm test` and lint on pull requests) is out of scope and becomes its own change. It is independent of releasing; each could ship alone. Etienne approved one pull request check workflow, and that is the surface check.
- A merge without a fragment releases a patch, as in MVPA.css. The request asks for "the same strategy".
- Surface rule ids are `layout`, `mod`, `option` and `choice`. `option` reads the keys of the top-level `options` object of each `layouts/*.json`; `choice` reads `options.<key>.choices[].value`. Choice values count as public surface because a user's `settings.json` selects one by value. A JSON file that does not parse at a ref throws, so the check fails loudly.
- The existing `0.1.0` needs no special case: `latestVersion` is the max of `package.json` and the `X.Y.Z` tags (both `0.1.0`), there is no `Release 0.1.0` commit to reconcile, and `isUnreleased` is true because no release commit exists. The first run releases `0.1.1` from this change's `patch` fragment.
- No moving major tag, as in MVPA.css.
- This change's fragment is `level: patch`, under `### Changed`: the layout and the mods do not change; only how releases are made.
- Executables live at `script/semver/bin/release.js` and `script/semver/bin/surface.js`, not extensionless as in MVPA.css: `release.js` in `script/semver/` is already the `Release` class, and a `.js` file is linted by `eslint .` without a config edit.
- `Invalid` and `Failed` live in `script/semver/errors.js` instead of as nested classes, to avoid an import cycle between `level.js` and `fragment.js`.
- `package.json` and `package-lock.json` are stamped by a JSON round trip guarded for byte identity, not by a text replace, because npm writes both as `JSON.stringify(value, null, 2) + "\n"`.
- The workflow safety tests read the YAML as text with line-anchored patterns, because there is no YAML parser. A pure reformat of a workflow fails the tests; that fails closed. The MVPA.css test that requires at least one third-party action changes to "every `uses:` is `actions/...` or pinned to a 40-hex commit", because these workflows use only `actions/checkout` and `actions/setup-node`.
- The release date is the UTC day, because the runner's clock is UTC.
- The workflows use the action versions MVPA.css uses (`actions/checkout@v7.0.1`, `actions/setup-node@v7`) with `node-version: lts/*`.

## Integration points

- GitHub Actions: the `push` to `main` and `workflow_dispatch` events (release), the `pull_request` event (surface check).
- `GITHUB_TOKEN` with `contents: write` in the release job only; `gh release list` and `gh release create` on the runner.
- `git` on the runner and in the test fixtures (temporary repositories with a bare `origin`).
- No npm inside the release run (see Decisions).
- The lefthook pre-push job runs `npm test`, so the new tests run before every push.

## Files that change

New:

- `script/semver/errors.js`, `shell.js`, `level.js`, `version.js`, `front_matter.js`, `fragment.js`, `release.js`, `snapshot.js`, `surface_change.js`, `pull_request.js`, `semver.js` — generic modules, ported from MVPA.css.
- `script/semver/rules.js` — this repository's surface rules.
- `script/semver/stamp.js` — this repository's stamped paths.
- `script/semver/repository.js` — the release run; generic, it takes the paths from `stamp.js`.
- `script/semver/bin/release.js`, `script/semver/bin/surface.js` — the two commands.
- `changelog.d/README.md` — how to write a fragment; the rule ids `layout`, `mod`, `option`, `choice`.
- `changelog.d/release-on-merge.md` — this change's fragment, `level: patch`.
- `.github/workflows/release.yml` — MVPA.css's file with `setup-rv` replaced by `actions/setup-node` (`lts/*`), no `npm ci`, an `::add-mask::` of the encoded token, the command `node script/semver/bin/release.js`, and the token passed to git through `GIT_CONFIG_*` env instead of `git remote set-url`.
- `.github/workflows/surface.yml` — MVPA.css's file with `setup-node` and `node script/semver/bin/surface.js "origin/${BASE_REF}" HEAD`, `BASE_REF` set from `github.base_ref` in the step's `env`. No `npm ci`: built-ins only.
- `test/semver_fixture.js` — a temporary repository with a bare `origin`, a runner that records `gh`, stubs `npm` and runs real git, and a tree with `layouts/right.json` and two mod folders. Every fixture git call, and the `Shell` it hands to `Repository`, runs with `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_SYSTEM=/dev/null`, as `git()` in `test/helpers.js` does, plus local `user.*`, `commit.gpgsign false`, `tag.gpgsign false` and `core.hooksPath /dev/null`, so Etienne's signing config never runs. Not a `.test.js` file, so `node --test` does not run it.
- `test/release_shell.test.js`, `test/release_snapshot.test.js`, `test/release_level.test.js`, `test/release_version.test.js`, `test/release_front_matter.test.js`, `test/changelog_fragment.test.js`, `test/release_notes.test.js`, `test/release_stamp.test.js`, `test/release_publish.test.js`, `test/release_on_merge.test.js`, `test/public_surface_rules.test.js`, `test/public_surface_change.test.js`, `test/public_surface_check.test.js`, `test/release_workflow.test.js`, `test/release_generic_files.test.js`.

Changed:

- `CHANGELOG.md` — the release line becomes "A release is a tag `X.Y.Z` and a GitHub Release that holds its section below. The release workflow makes both when a pull request merges; `changelog.d/README.md` says how to describe a change."
- `AGENTS.md` — a Releases part: add a fragment per pull request (without one the merge releases an empty patch), never edit `CHANGELOG.md` or the version by hand, the surface check and its overrides, `script/semver` mirrors MVPA.css. Commands: `bin/surface.js`; `bin/release.js` marked CI-only. Recovery: the surface check is not a required check, so an invalid fragment or a failing test can reach `main`; every release run then fails, and a fix pull request repairs `main`. A branch protection or ruleset on `main` would refuse the bot's push. The lint line covers `script/`.
- `GLOSSARY.md` — the eight terms under Design › Domain terms. Written by the session that accepts this plan, in its own commit (`docs: glossary terms for release-on-merge`), not by the implement stage.
- `test/repository.test.js` — one test: `package-lock.json` carries the package version twice.

Not changed: `package.json`, `package-lock.json` (only release commits change them), `eslint.config.js`, `test/helpers.js`, everything under `layouts/` and `mods/`.

## Order of work

1. Write `test/semver_fixture.js` and the acceptance test `test/release_on_merge.test.js` ("two fragments release one major version"). Run it; watch it fail because `script/semver/` does not exist.
2. `errors.js`, `shell.js`, `level.js`, `version.js` with their unit tests.
3. `front_matter.js` and `fragment.js` with their unit tests (`rules.js` first for `ids()`).
4. `release.js`, `stamp.js` with their unit tests.
5. `repository.js` and `bin/release.js`, the `release_publish` tests; the acceptance test turns green.
6. `snapshot.js`, `surface_change.js`, `pull_request.js`, `bin/surface.js`, the surface tests.
7. `semver.js` barrel and `test/release_generic_files.test.js`.
8. The two workflows and `test/release_workflow.test.js`.
9. `changelog.d/README.md`, `changelog.d/release-on-merge.md`, `CHANGELOG.md`, `AGENTS.md`, the `package-lock.json` test in `test/repository.test.js`.
10. `npm test` and `npm run lint` green (the glossary terms are not this stage's: the accepting plan session wrote them); run `node script/semver/bin/surface.js origin/main HEAD` on this branch and see it pass with this change's fragment; record the evidence.

## Risks

- The surface check is not binding: `main` has no branch protection, so a red check still merges. A merged invalid fragment or failing test makes every later release run fail until a fix pull request lands. The check also runs the pull request head's own `rules.js`, so a pull request can weaken its own check. `AGENTS.md` says how to recover. A required status check is out of scope.
- No CI runs `npm test` on GitHub (a separate change, `ci-on-pull-requests`); the release run no longer runs it either. Until that change lands, the lefthook pre-push job is the only place the tests run.
- The first real release happens only after Etienne merges, so the workflow's end-to-end run on GitHub is not proven before the pull request. Mitigation: the acceptance test runs the whole release against a real bare repository; the first merge is watched, and `workflow_dispatch` can re-run it. A failed first run leaves `main` unchanged (rollback), or leaves a release commit that the next run reconciles.
- A future branch protection or ruleset on `main` refuses the bot's push. The run then fails after 3 attempts and pushes nothing. Out of scope; `AGENTS.md` notes it.
- The front matter parser is new code, not a YAML library. It refuses everything outside the subset, so a wrong fragment fails the surface check instead of being misread.
- The text-based workflow tests fail on a harmless reformat of a workflow. That is a false failure, never a silent pass.
- A herdr-app update that changes the layout's options shows up in the surface check as a removal; the pull request then needs `major` or an override. That is intended.
- Rejected: a YAML npm package (rule 11, no approved dependency), JSON front matter (would break the fragment format MVPA.css and appkit share), the two-module design (see Alternatives).

## Proof

- Minor fragment on `1.0.0` releases `1.1.0` with commit, both stamps, section, deleted fragment, tag and GitHub Release notes → `test/release_publish.test.js` `a minor merge releases the next minor and deletes the fragment` (asserts `package.json`, both `package-lock.json` versions and the notes passed to `gh release create`)
- Two fragments release one major version with merged notes → `test/release_on_merge.test.js` `two fragments release one major version`; `test/release_notes.test.js` `notes list sections in order and number upgrading steps across fragments`
- A merge without a fragment releases a patch with a heading-only section → `test/release_publish.test.js` `a merge without a fragment releases a patch`
- Nothing since the last release commit releases nothing and prints `nothing to release` → `test/release_publish.test.js` `a release commit tip releases nothing`; `test/release_on_merge.test.js` `the release command prints nothing to release on a release commit tip`
- A release run outside GitHub Actions refuses → `test/release_on_merge.test.js` `the release command refuses outside GitHub Actions`
- An annotated tag on its release commit counts as published → `test/release_publish.test.js` `an annotated tag on the right commit is accepted`
- No npm code runs beside the write token → `test/release_publish.test.js` `the release runs no npm command`; `test/release_workflow.test.js` `the release job runs no npm code beside the write token`, `the token never sits in the remote url`, `the encoded token is masked in the log`
- First run after this change releases `0.1.1`, not `0.1.0` → `test/release_publish.test.js` `an annotated 0.1.0 tag and release without a release commit release 0.1.1`
- A release commit without tag or GitHub Release is repaired first → `test/release_publish.test.js` `a missing release is repaired before the next release`, `reconcile repairs every release commit after the last published one`
- A tag on another commit stops the run → `test/release_publish.test.js` `a tag on another commit stops the release`
- A refused push rolls back and retries at most 3 times; a late fragment joins → `test/release_publish.test.js` `a rejected push is retried with the new main`, `a late major fragment joins the retried release`, `three rejected pushes fail and leave origin unchanged`
- An invalid fragment on `main` pushes nothing → `test/release_publish.test.js` `an invalid fragment on main pushes no commit and no tag`; `test/release_on_merge.test.js` `the release command prints an error and exits one`
- A fragment with a non-ASCII name is checked, released and deleted like any other (git calls run with `core.quotePath=false`) → `test/public_surface_check.test.js` `a fragment with a non-ASCII name passes`; `test/release_publish.test.js` `a fragment with a non-ASCII name is released and deleted`
- Only release commits on the first-parent line of `main` count; a `Release X.Y.Z` subject inside a merged branch does not → `test/release_publish.test.js` `a Release subject inside a merged branch is no release point`
- The release commit holds only stamped paths and fragments → `test/release_publish.test.js` `the release commit holds only the stamped paths and the fragments`
- Invalid fragments fail the surface check with the file named → `test/changelog_fragment.test.js` (one test per rule, each asserting the path in the message), `test/release_front_matter.test.js` (one test per refused form), `test/public_surface_check.test.js` `an invalid fragment fails and names its file`
- Editing, deleting, renaming or replacing an existing fragment with a symlink fails → `test/public_surface_check.test.js` `editing a fragment the pull request did not add fails`, `deleting a fragment the pull request did not add fails`, `renaming a fragment the pull request did not add fails`, `replacing a fragment with a symlink fails`
- Invariant: a pull request adds no file to `changelog.d/` but `.md` fragments, and the check reads each added fragment at `head`, enforced by `PullRequest#strayFiles` and `Snapshot#read` → `test/public_surface_check.test.js` `a file in changelog.d that is not a markdown fragment fails`, `the fragments are read at head, not from the working tree`
- Removing a layout, mod, option or choice below major fails and names it → `test/public_surface_change.test.js` `a removed layout fails below major`, `a removed mod fails below major`, `a removed option fails below major`, `a removed choice fails below major`; `test/public_surface_check.test.js` `the check exits one below major without an override`
- Major or an override with a reason passes and prints the override → `test/public_surface_change.test.js` `major accepts any removal`, `an override covers only its own rule`; `test/public_surface_check.test.js` `the check exits zero and prints the rule id and reason`, `a major fragment passes`
- A removal already on `main` does not fail a later pull request → `test/public_surface_change.test.js` `a removal already on the base is not blamed`
- Additions pass at any level → `test/public_surface_change.test.js` `added surface passes at patch`
- Release workflow safety → `test/release_workflow.test.js` `the release runs one at a time`, `the release checks out main with history and tags`, `the release uses only the github token`, `the token reaches only the release step`, `the checkout keeps no credentials for later steps`, `every action is first-party or pinned to a commit`, `the release runs the script on a push to main`, `every action in the release job is pinned to a commit`
- The surface workflow only reads → `test/release_workflow.test.js` `the surface workflow only reads the repository`
- This branch passes its own surface check → check: `node script/semver/bin/surface.js origin/main HEAD` exits 0 in the worktree.
- Invariant: release commit holds only stamped paths, enforced by `Repository#verifyCommit` → `test/release_publish.test.js` `the release commit holds only the stamped paths and the fragments`
- Invariant: branch and tag land together, enforced by `push --atomic` and `rollback` → `test/release_publish.test.js` `the push is atomic`, `three rejected pushes fail and leave origin unchanged`
- Invariant: the three root versions agree, enforced by `stamp.versionSource` → `test/release_stamp.test.js` `an out-of-step lock file is refused`; `test/repository.test.js` `package-lock.json carries the package version twice`
- Invariant: a release never adds a second section for a version, enforced by `stamp.changelogText` → `test/release_stamp.test.js` `a version that already has a section is refused`, `a version that already has a section on another day is refused`
- Invariant: generic modules name nothing of this repository → `test/release_generic_files.test.js` `generic files name no repository paths`
- Invariant: the release run starts only on GitHub Actions → `test/release_on_merge.test.js` `the release command refuses outside GitHub Actions`
- Query count: not affected, no database.

Per changed file, the unit tests expected:

- `script/semver/shell.js`: `Shell#call returns the output`, `Shell#call throws Failed with the output when the command fails`, `Shell#call runs with the given environment`
- `script/semver/level.js`: `Level.parse refuses an unknown level`, `Level.max picks the highest`, `Level#isMajor`
- `script/semver/version.js`: `Version.parse refuses a v prefix and partial versions`, `Version#bump resets lower parts`, `Version.max picks the highest`
- `script/semver/front_matter.js`: `safeLoad reads a block mapping`, `reads a nested overrides mapping`, `reads a flow mapping`, `reads quoted and plain scalars`, `ignores comments`, `gives null for an empty document`, `refuses an anchor, an alias, a tag, a block scalar, a multi-line flow mapping, deeper nesting, a tab and a duplicate key, each with its line number`
- `script/semver/fragment.js`: `Fragment.read refuses no front matter`, `refuses front matter that is not a mapping`, `refuses text before the first heading`, `refuses no section`, `refuses a repeated section`, `refuses an unknown section`, `refuses Upgrading below major`, `refuses major without numbered steps`, `keeps indented continuation lines of a step`, `refuses a stray line in Upgrading`, `refuses an unknown override rule`, `refuses an override without a reason`
- `script/semver/release.js`: `Release.plan bumps by the highest level`, `bumps a patch without fragments`, `notes list sections in order and number upgrading steps across fragments`, `consumed lists the fragment paths`
- `script/semver/stamp.js`: `versionSource stamps package.json changing one line`, `stamps package-lock.json changing two lines`, `an out-of-step lock file is refused`, `a file not in npm format is refused`, `changelogText inserts above the first release heading`, `a version that already has a section is refused`, `a version that already has a section on another day is refused`, `a changelog without a release heading is refused`, `stamping the real CHANGELOG.md keeps its header`
- `script/semver/repository.js`: the `release_publish` tests above, plus `latest version is the max of the file and the tags`, `fragments are ordered by when they were added`, `a gh release list error fails the run`
- `script/semver/snapshot.js`: `paths lists the tree at the ref`, `read gives the file at the ref`, `read gives an empty string for an absent path`
- `script/semver/surface_change.js` `Verdict`: `passed is true without failures`, `lines put failures before overrides`
- `script/semver/semver.js`: `semver.js re-exports every module` (in `test/release_generic_files.test.js`)
- `script/semver/rules.js`: `ids name the four rules`, `layout names each layouts json`, `mod names each folder under mods`, `option names each top-level option`, `choice names each choice value`, `a file inside a mod folder is not surface`
- `script/semver/surface_change.js` and `pull_request.js`: the `public_surface_change` and `public_surface_check` tests above
- `script/semver/bin/surface.js`: `the check exits zero and prints the rule id and reason`, `the check exits one below major without an override`, `wrong arguments exit two`
- `script/semver/bin/release.js`: `test/release_on_merge.test.js` runs it in the fixture's work clone with `GITHUB_ACTIONS=true` and fake `gh` and `npm` executables first on `PATH` (the `npm` stub logs and fails, so any use shows): `the release command prints the released version` (`released 2.0.0`, exit 0), `the release command prints nothing to release on a release commit tip` (exit 0), `the release command prints an error and exits one` (an invalid fragment on `main`), and without `GITHUB_ACTIONS`: `the release command refuses outside GitHub Actions` (exit 1, origin unchanged).

Test setup: `test/semver_fixture.js` builds a bare `origin` and a work clone in a temporary folder per test, with real git and no global or system git config. The work clone starts at `1.0.0`: `package.json`, a `package-lock.json` with both root versions, and a `CHANGELOG.md` with `## 1.0.0 - 2026-01-01`; the `0.1.0` case builds its own start state with an annotated tag. Its runner records `gh` calls and returns a fixed release list, and stubs `npm` as a logging failure that no release may call. The surface tests build `layouts/right.json` with two options and their choices, and two mod folders. No network.

---
Domain skills applied: software-design, glossary, diagrams, object-oriented-design, dependencies.

## Critique

### Round 1 (claude -p --model opus --permission-mode plan)

- The write token reaches third-party npm code: the release step's `git remote set-url` and `GH_TOKEN` env reach `npm test` and `npm run lint` → fixed (the workflow passes the token to git through `GIT_CONFIG_*` env with an `http.extraheader`, never into `.git/config`; `Repository#commit` runs the checks through a `Shell` whose environment drops `GH_TOKEN`, `GITHUB_TOKEN` and `GIT_CONFIG_*`; new criterion, invariant and Proof lines `the checks run without the token in their environment` and `the token never sits in the remote url`)
- The surface check is not binding without branch protection, an invalid fragment or failing test on `main` blocks every release, and a pull request runs its own `rules.js` → fixed (all three named under Risks; `AGENTS.md` gets the recovery path)
  - The proposed tests job inside `surface.yml` is not taken: a general CI workflow is out of scope as its own change, and a test job is that change under another file name.
- `bin/release.js` resets the checked-out branch and pushes with the developer's credentials when run locally → fixed (it refuses with exit 1 unless `GITHUB_ACTIONS` is `true`; new criterion, invariant and test `the release command refuses outside GitHub Actions`; `AGENTS.md` marks it CI-only)
- `level: huge` does not name the file, since `Level.parse` and `safeLoad` take no path → fixed (`Fragment.read` prefixes every `Invalid` with `<path>: `; the fragment tests and `an invalid fragment fails and names its file` assert the path)
- The duplicate-section invariant is not enforced: MVPA.css refuses only the same date, and the existing test checks presence only → fixed (`changelogText` refuses any `## X.Y.Z ` heading whatever its date; the invariant is split into presence, enforced by the existing test, and no second section, with the new test `a version that already has a section on another day is refused`)
- The test fixture inherits Etienne's global `tag.gpgsign` and `commit.gpgsign`, so the annotated-tag test would try to sign → fixed (every fixture git call and the fixture's `Shell` run with `GIT_CONFIG_GLOBAL=/dev/null` and `GIT_CONFIG_SYSTEM=/dev/null`, as the `git` helper in `test/helpers.js` does, plus local `tag.gpgsign false`; verified that the global config sets both to true)
- The first criterion starts at `0.1.0` while its Proof test starts at `1.0.0`, and the fixture's files and version are not stated → fixed (the criterion now reads `1.0.0` to `1.1.0`; Test setup states the fixture's `package.json`, `package-lock.json` and `CHANGELOG.md`; the test asserts both lock versions and the `gh release create` notes)
- `repair` compares the remote tag object of an annotated tag with the commit and would refuse a correct annotated tag, such as this repository's `0.1.0` → fixed (compare with the peeled `refs/tags/X^{}` when present; verified `git ls-remote` gives the tag object `893583b` and the peeled commit `1b865de` for `0.1.0`; new criterion and test `an annotated tag on the right commit is accepted`)
- The `nothing to release` output has no Proof, only the returned value → fixed (new `bin/release.js` tests for `nothing to release`, for the error message with exit 1, and for the refusal outside GitHub Actions)
- `Snapshot`, `Verdict` and the `semver.js` re-exports have no unit tests → fixed (added `test/release_snapshot.test.js`, `test/release_shell.test.js`, the `Verdict` tests and `semver.js re-exports every module`)
- The generic-files test names neither its files nor its forbidden words, and `repository.js` is not classed → fixed (the invariant lists the twelve generic modules, `repository.js` included, and the forbidden words `herdr`, `layouts/`, `mods/`, `package.json`, `package-lock`, `CHANGELOG.md`, `npm`)
- `GLOSSARY.md` is missing from the file list and the order of work → fixed (listed under Files that change as the accepting plan session's own commit, as the plan skill prescribes; step 10 says it is not the implement stage's)
- "Every pull request adds a fragment" is stated but not enforced → fixed (reworded to "should add"; the criterion and `AGENTS.md` say a merge without one releases a patch whose section holds only its heading)
