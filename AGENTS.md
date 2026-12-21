# herdr-right-sidebar-layout

## What this is

A herdr-app layout with the sidebar on the right, and the two mods it needs: `tabs-right` (the tabs bar) and `pane-right` (the pane header). The layout is `layouts/right.json`; the mods are in `mods/`. Etienne and anyone who installs it by clone and link use it. Both mods are clones of Herdr's shipped mods and stay diff-able against them.

The sidebar needs the `space-folders` mod from `jankeesvw/herdr-space-folders`. Install it too, or the sidebar shows no spaces.

## Domain

Terms are in `GLOSSARY.md`: mirror edit, sheet, sheet margin, program ink. Use them in code, tests and docs.

- `layouts/right.json` is herdr-app's shipped `main.json` plus nine mirror edits and nothing more. `test/layout.test.js` holds the list and compares both files.
- The layout names no `theme`, so an install shows the theme of its own `settings.json`, else graphite or paper.
- `mods/tabs-right` is the shipped `sheet-tabs` mod with a licence header and 17 hand edits. `mods/pane-right` is the shipped `pane` mod with a licence header and four hand edits. The tests rebuild each clone from the shipped files and compare.
- The repository holds exactly `layouts/right.json`, `mods/tabs-right/` and `mods/pane-right/`. An installer links `layouts/<name>.json` and every `mods/*` folder, so nothing else may sit there.

## Commands

- `npm ci` — install ESLint.
- `npm test` — `node --test` with a resolve hook that maps `herdr`, `gpui-kit` and `gpui-base` to `test/stubs/`. Tests that compare with herdr-app's shipped files skip when `~/.config/herdr-app` lacks them. Tests that run `herdr-app check` skip when herdr-app is not installed.
- `npm run lint` — ESLint on `test/`, `script/` and the config. It skips `mods/`.
- `node script/semver/bin/surface.js <base> <head>` — the pull request surface check, such as `origin/main HEAD`. Exit 0 passes, 1 fails, 2 is a usage error.
- `node script/semver/bin/release.js` — the release run. CI only: it refuses outside GitHub Actions, because it resets the branch and pushes.

## Releases

Each merge to `main` ends as one release: a commit `Release X.Y.Z`, a tag `X.Y.Z` (no `v` prefix) and a GitHub Release. `.github/workflows/release.yml` runs `script/semver/bin/release.js`. It is a Node port of the tool in `eirvandelden/MVPA.css` (`script/semver/`), one module per Ruby file, so a fix there backports file by file. Only `rules.js` and `stamp.js` name this repository.

- Add a fragment `changelog.d/<branch-slug>.md` to each pull request. It holds a `level` (`patch`, `minor`, `major`) and the changelog text. `changelog.d/README.md` has the format. Without a fragment the merge releases a patch whose section holds only its heading.
- Never edit `CHANGELOG.md`, the version in `package.json` or `package-lock.json` by hand, and never edit or delete a fragment that is on `main`. Only a release commit changes them.
- `.github/workflows/surface.yml` runs the surface check on each pull request. Removing a layout, a mod, a layout option or an option choice needs `level: major`, or an `overrides` entry with a reason for the rule (`layout`, `mod`, `option`, `choice`).
- The surface check is not a required check, and `main` has no branch protection. An invalid fragment can still merge. Every release run then fails until a fix pull request repairs `main`. A branch protection or ruleset on `main` would refuse the release bot's push.
- The release job installs and runs no npm package, so it does not test or lint. Any process in that job can read the write token, so never add `npm ci`, `npm test` or another package to it. No workflow runs the tests on GitHub yet; the lefthook pre-push job runs them locally.

## Gotchas

- A herdr-app update can change `main.json`, `sheet-tabs` or `pane`. A mirror edit or hand edit test then fails. That is the signal to backport the upstream change.
- `main.js` imports only `herdr`, `gpui-kit` and `gpui-base`. herdr-app refuses a path import (`./`, `../`, `/`) from a linked mod folder. `test/repository.test.js` enforces this. The runtime is QuickJS.
- ESLint skips `mods/**`: the clones keep Herdr's code, such as the unused `render(cx)` parameter, and a fix would break the minimal diff.
- The clones keep Herdr's Apache-2.0 license (`LICENSE-APACHE`). Each `main.js` starts with a header that marks it as a changed copy. `NOTICE` says which files.
- herdr-app writes `jsconfig.json` and `*.d.ts` files into a loaded mod folder. They are git-ignored.
- Never edit the shipped mods or layouts under `~/.config/herdr-app`. herdr-app overwrites them on update.
- `tabs-right` opens the shipped `sheet-tabs` popup for its "more" buttons (`openOverlay({ mod: "sheet-tabs" })`), because the clone does not carry the popup code. Its `if (this.menu) return this.renderMenu(t);` line stays from the shipped file but never runs: `this.menu` is set only in the popup.
- A symlinked mod folder is not watched. After a change, restart herdr-app or relink.
