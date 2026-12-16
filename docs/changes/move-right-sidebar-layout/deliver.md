# Delivery account: move-right-sidebar-layout

Plan: `docs/changes/move-right-sidebar-layout/plan.md` (accepted 2026-12-15, autonomous, Codex: no). Coordinator: herdr-app terminal t20d.

## Behaviour delivered

- The repository holds the right sidebar layout as herdr.dev expects a shared layout: `layouts/right.json`, `mods/tabs-right/` and `mods/pane-right/`, 16 tracked files, and nothing else under `layouts/` or `mods/`.
- `right.json` has no root `theme` and no `golden-ratio` block, so an install shows the theme of its own `settings.json`, else graphite or paper.
- `tabs-right` is re-cloned from Herdr's `sheet-tabs` 0.1.21 with the same 17 hand edits, in its own commit after the unchanged move: hidden tabs fade and get "more" buttons, and the tab-strip scrollbar is gone. Its "more" buttons open Herdr's shipped `sheet-tabs` popup (Etienne's choice). `pane-right` and the layout still match herdr-app 0.1.21.
- Each clone's `main.js` starts with a licence header that names its Herdr source as a changed Apache-2.0 copy.
- The dotfiles Ruby tests are ported to `node --test` in four files (layout, tabs clone, pane clone, repository) with one `test/helpers.js`, space-finder's resolve hook and throwing host module stubs.
- `LICENSE` (MIT), `LICENSE-APACHE` (identical to herdr-space-finder's) and `NOTICE`, which gives Apache-2.0 to every file under `layouts/` and `mods/`.
- `package.json` and `CHANGELOG.md` at `0.1.0`; `AGENTS.md` names the `space-folders` dependency (`jankeesvw/herdr-space-folders`); `GLOSSARY.md` holds Mirror edit, Program ink, Sheet and Sheet margin.

## Evidence

- `npm test`: 41 pass, 0 fail, 0 skipped, on herdr-app 0.1.21 (delivery-evidence `npm-test`).
- `npm run lint`: exit 0 (`npm-lint`).
- `herdr-app check` on both mods, linked into a scratch `HERDR_APP_HOME` under `/tmp` the way the installer links them: both exit 0; `git status` stays empty after herdr-app writes `jsconfig.json` and `gpui-kit.d.ts` (`herdr-app-check-linked`).
- `right.json` holds no root `theme` and no `golden-ratio` (`layout-theme-golden-ratio`).
- `LICENSE-APACHE` identical to herdr-space-finder's, `LICENSE` is MIT, `AGENTS.md` names `jankeesvw/herdr-space-folders`, `NOTICE` covers every copied file (`licences-and-docs`).
- Red first: "the root sets no theme" and "the work column" failed on the copied file before the edit; the changelog test failed before `CHANGELOG.md`; the tabs comparison failed against 0.1.21 before the re-clone; the stray-file test failed with ENOTDIR before its fix.

## Assertion audit

Every assertion of the in-scope Ruby tests has a JS home (implement report, confirmed by review round 1):

- `herdr_app_look_test.rb`: every layout, tabs and pane test, in `test/layout.test.js`, `test/tabs_clone.test.js` and `test/pane_clone.test.js`. Changed as planned: no root theme, the work column without golden-ratio, the mirror edits without the theme merge and the golden-ratio append. Dropped as planned: the golden-ratio test.
- `herdr_app_pane_right_test.rb`: the three `programInk` tests, `test/pane_clone.test.js` tests 3–5.
- `herdr_app_package_test.rb`: the tracked-files analogue (16 paths), space-folders (in the layout test), generated files ignored, no path import, the import guard, loads through links, in `test/repository.test.js` and `test/layout.test.js`.
- Left in dotfiles as planned: the four theme and settings tests and `test_the_sheet_stands_out_from_the_chrome`.

## Review outcome

Four rounds by the Claude `reviewer` agent; no Important finding in any round.

- Round 1: four nits. Fixed: the path import scan skips a stray file beside the mod folders (regression test first); `NOTICE` names every file copied from Herdr; `ROOT` is signed. Dismissed: the Node 26 `module.register()` warning, because `test/register.js` stays identical to herdr-space-finder's.
- Round 2: the changelog licence line now matches `NOTICE`.
- Round 3: the plan records the wider licence scope; Etienne decided it.
- Round 4: clean.

## Departures from the plan

- The 0.1.21 re-clone changes two import lines inside hand edits 1 and 2 (no `Scrollbar`; `props` added), with the same 17 edits.
- `eslint.config.js` also ignores `node_modules/**` and drops the unused `setImmediate` global.
- `NOTICE` gives Apache-2.0 to every file under `layouts/` and `mods/`, not only the three changed files; Etienne decided this during review, and the plan records it.

## Limitations

- The layout was not switched to in a running herdr-app window; its look was not checked by eye.
- The "more" buttons rely on herdr-app shipping `sheet-tabs`. The clone keeps one `renderMenu` call that never runs.
- Without herdr-app or its shipped files (CI later), 11 tests skip, including every comparison with Herdr's shipped files.
- `test/register.js` prints a Node 26 DEP0205 warning until one follow-up moves herdr-space-finder and this repository to `module.registerHooks()`.

## For the coordinator

- Tag `0.1.0` and create the Release after merge. `CHANGELOG.md` dates `0.1.0` 2026-12-15: correct it at tag time if the date differs.
- Dotfiles follow-ups: set the Personal pair (`solunized-light-blue`, `solunized-dark-blue`) in `settings.json`, which also colours `main`; remove the moved files; keep `test_the_sheet_stands_out_from_the_chrome`. The dotfiles look test has been red since herdr-app 0.1.21 (30 runs, 1 failure), until the move removes the tabs test there.
