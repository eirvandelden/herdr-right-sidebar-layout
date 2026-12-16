# Plan: Move the right sidebar layout into herdr-right-sidebar-layout

Author: Etienne van Delden de la Haije. Status: accepted (2026-12-15). Type: refactor. Delivery: autonomous. Codex: no.

## Problem

The right sidebar layout (`layouts/right.json`, `mods/tabs-right`, `mods/pane-right`) lives only as stowed files in the dotfiles `herdr-app` package. Nobody else can install it, and it cannot be released or rolled back on its own. Its `right.json` names the Personal theme pair (`solunized-light-blue`, `solunized-dark-blue`), which only dotfiles ships, so the layout would name themes another person's install lacks. The repository `eirvandelden/herdr-right-sidebar-layout` exists, public, with one bare initial commit.

## Proposed outcome

- The repository holds the layout as herdr.dev expects a shared layout folder: `layouts/right.json` and the `mods/tabs-right/`, `mods/pane-right/` it needs. The dotfiles installer links exactly those paths from a clone.
- `right.json` has no `golden-ratio` node and no root `theme`, so any install shows its own `settings.json` theme (else graphite or paper).
- The moved tests run with `npm test` (`node --test`) and still prove the clones are minimal diffs of the shipped herdr-app files.
- The code is licensed MIT, and the copies of Herdr's files keep Apache-2.0, as in herdr-space-finder.
- `CHANGELOG.md` and `package.json` describe version `0.1.0`, ready for the coordinator to tag.

## Affected users and systems

- Anyone who installs the layout from GitHub (or herdr.dev, once a later plan adds `RECIPE.md` and the topic).
- Etienne, through the dotfiles installer and dotfiles `settings.json` (a later dotfiles change, not this one).
- The coordinator (herdr-app terminal t1vq), which tags `0.1.0` (signed) and creates the GitHub Release after merge.
- herdr-app's shipped files under `~/.config/herdr-app/` (`layouts/main.json`, `mods/sheet-tabs`, `mods/tabs`, `mods/pane`, `mods/sheet-pane`): read by tests, never edited.

## Constraints

- Do not tag or release. Never run stow. Do not touch the dotfiles repository (read only: it is the source of the moved files).
- The repository keeps exactly `layouts/right.json` and `mods/{tabs-right,pane-right}`: the installer links `layouts/<name>.json` and every `mods/*` folder.
- The clones stay minimal diffs of the shipped herdr-app files, proven by the hand-edit and mirror-edit tests. herdr-app 0.1.21 is installed: its `main.json` and `pane` still match the clones; its `sheet-tabs` changed (fades and "more" buttons for hidden tabs, no tab-strip scrollbar), so the 0.1.20 `tabs-right` no longer matches, and the dotfiles look test is red (30 runs, 1 failure). The 0.1.20 `sheet-tabs` source is no longer on disk.
- herdr-app (`~/.config/herdr-app/AGENTS.md`): a layout without a root `theme` shows `settings.json`'s theme, else graphite or paper; the theme picker overrides any layout and stays on it; what a theme name with no file does is undocumented.
- `main.js` imports only `herdr`, `gpui-kit`, `gpui-base`: herdr-app's loader refuses a path import whose real path leaves the mod folder (dotfiles `test/herdr_app_package_test.rb` lines 80–81). The runtime is QuickJS.
- Tests that compare with shipped herdr-app files skip when those files are absent; tests that run `herdr-app check` skip when herdr-app is not installed.
- Approved permissions: ESLint (`@eslint/js`, `eslint`) as devDependencies, as herdr-space-finder has them; push the branch to `origin`; open a draft pull request. No gems, system tools, migrations or deploy files.

## In scope

- Copy from dotfiles `herdr-app/.config/herdr-app/` (no history): `layouts/right.json`, `mods/tabs-right/{main.js,mod.json,foot-left.svg,foot-right.svg,win-close.svg,win-max.svg,win-min.svg,win-restore.svg}`, `mods/pane-right/{main.js,mod.json,close.svg,split-down.svg,split-right.svg,unzoom.svg,zoom.svg}`. Not `jsconfig.json` or `*.d.ts`.
- `right.json`: remove the root `theme` key and the `golden-ratio` node at the end of the `work` column. Nothing else changes.
- Each clone's `main.js`: add a 2-line licence header at the top.
- Re-clone `tabs-right` from the shipped `sheet-tabs` 0.1.21 with the same 17 hand edits, in its own commit after the unchanged move; its `mod.json` `cloned_from.version` becomes `0.1.21`.
- Port the in-scope Ruby tests to `node --test` (design C below).
- Tooling as herdr-space-finder has it: `package.json`, `package-lock.json`, `eslint.config.js`, `lefthook.yml`, `.gitignore`, `.claude/settings.json`.
- Docs: `AGENTS.md` (with `CLAUDE.md` linked to it), `GLOSSARY.md`, `REVIEW.md`, `CHANGELOG.md`, `NOTICE`.
- Licences: `LICENSE` (MIT), `LICENSE-APACHE`.

## Out of scope

- README, preview, CI, Dependabot, RECIPE.md, the `herdr-layout` repository topic (their own plans).
- Tagging and releasing `0.1.0`.
- Git history of the moved files.
- `golden-ratio`.
- Any dotfiles change, including setting the Personal pair in dotfiles `settings.json`, removing the moved files there, and keeping `test_the_sheet_stands_out_from_the_chrome` there; the report names these for the coordinator.
- The four theme and settings tests of the dotfiles look test (`test_settings_leave_the_accent_to_the_theme`, `test_each_owned_theme_has_a_theme_file`, `test_the_herdr_app_themes_match_ghosttys_solunized_colors`, `test_the_themes_match_the_solunized_dist`) and `test_the_sheet_stands_out_from_the_chrome`: they read dotfiles' theme files and stay there.
- The package test's dotfiles-only tests (stow, settings, sounds, Brewfile, agent lists).
- Any change in what the layout or the clones do, other than the `tabs-right` backport to `sheet-tabs` 0.1.21.

## Acceptance criteria

- A clone of the repository has `layouts/right.json`, `mods/tabs-right/` and `mods/pane-right/`, and no other file under `layouts/` or `mods/`: the 16 tracked paths listed in In scope.
- The right layout shows no golden-ratio block: its work column holds tabs, work-body and work-bottom, in that order.
- The right layout names no theme, so an install with `"theme": "moss"` in `settings.json` shows moss on it.
- The right layout is the shipped `main.json` with the nine listed mirror edits and nothing more, in the shipped key order.
- `tabs-right/main.js` is the shipped `sheet-tabs/main.js` of herdr-app 0.1.21 (hidden tabs fade and get "more" buttons) after `mod.clone`'s renames, the licence header and the 17 listed hand edits; `pane-right/main.js` is the shipped `pane/main.js` after the rename, the licence header and its four hand edits; each `mod.json` is the shipped one plus `cloned_from`; every other file equals the shipped file.
- Each clone's `main.js` starts with a header that names its Herdr source as a changed Apache-2.0 copy and points to `LICENSE-APACHE`, also on a machine without herdr-app.
- The pane header writes `#ffffff` on a `#002b36` program background and `#000000` on `#fdf6e3`, and keeps the theme's `border`.
- `herdr-app check` accepts `mods/tabs-right` and `mods/pane-right`, also through a folder of per-file links.
- The `jsconfig.json`, `herdr.d.ts` and `gpui-kit.d.ts` that herdr-app writes into a clone's folder do not show in `git status`.
- No mod file imports a path (`./`, `../`, `/`).
- `package.json` says `0.1.0`, and `CHANGELOG.md` has a `## 0.1.0` section that lists the layout, both clones, the dropped `theme` and `golden-ratio`, the `tabs-right` backport to `sheet-tabs` 0.1.21, and the `space-folders` dependency.
- `AGENTS.md` names `jankeesvw/herdr-space-folders` as a mod the sidebar needs.
- `LICENSE` is MIT for Etienne; `LICENSE-APACHE` equals herdr-space-finder's; `NOTICE` says the code is MIT and every file under `layouts/` and `mods/`, a copy of Herdr's files, keeps Apache-2.0.
- `npm test` and `npm run lint` pass.

## Decisions

- Repository `eirvandelden/herdr-right-sidebar-layout`, public, released as a separate herdr-app mod like `herdr-space-finder` — prior art for layout, tooling and changelog.
- The first pull request moves `layouts/right.json` without the `golden-ratio` node, `mods/tabs-right`, `mods/pane-right`, with no git history — golden-ratio is not part of the layout; history was rejected.
- The moved tests keep the hand-edit and mirror-edit tests — the clones stay minimal diffs, so upstream fixes backport easily.
- Semver: `CHANGELOG.md` in Keep a Changelog form, version in `package.json`, first release `0.1.0`; dev tooling as herdr-space-finder has it — releases others and Etienne can roll back to.
- Note the `space-folders` dependency (`jankeesvw/herdr-space-folders`) in the docs — the sidebar needs it.
- Carry the glossary terms Mirror edit, Sheet, Sheet margin and Program ink, and carry the root theme test — they describe this layout.
- Ignore `jsconfig.json` and `*.d.ts` — herdr-app writes them into loaded mod folders.
- Drop the root `theme` from `right.json`; dotfiles `settings.json` sets the Personal pair later — it works for everyone (their settings theme, else graphite or paper), shrinks mirror edit 3 to `cloned_from` alone, and keeps the Personal pair in dotfiles on every machine; Etienne accepts that the pair then also colours `main`.
- Port the moved tests to `node --test` — one toolchain, as herdr-space-finder has.
- A mixed MIT and Apache-2.0 licence, mirroring herdr-space-finder fully: `LICENSE` (MIT), `LICENSE-APACHE`, a header comment in each clone's `main.js` as one more tested hand edit, and a `NOTICE` file with the licence sentence until the README plan — the repository is public and its clones are changed copies of Herdr's Apache-2.0 files.
- Autonomous delivery without Codex — Etienne's choice; it matches the coordinator's own mode.
- Test design C: four test files by artefact, space-finder's resolve hook, one `test/helpers.js` — the same shape as herdr-space-finder, each file a spec of one artefact.
- Every file under `layouts/` and `mods/` keeps Apache-2.0 in `NOTICE`, not only the three changed files (decided during review, 2026-12-16) — the 11 SVGs are byte copies of Herdr's assets and each `mod.json` is Herdr's plus `cloned_from`, so all are copies of Herdr's Apache-2.0 files.
- Re-clone `tabs-right` on `sheet-tabs` 0.1.21 in this pull request, after moving it unchanged — `npm test` stays green, it is the backport this repository exists for, and dotfiles stays untouched; Etienne accepts the 0.1.21 tab strip.
- The riskiest point is a port that drops an assertion: the delivery audits every Ruby assertion in scope against its JS home — a green suite does not prove the port is complete.

## Open questions

None.

## Design

### Domain terms

Carried from the dotfiles glossary, reworded for this repository:

- **Mirror edit** — one listed difference between `layouts/right.json` and the shipped `main.json` it was cloned from; `test/layout.test.js` applies the list to compare both files.
- **Sheet** — the rounded `sheet` row in the `background` color that holds a layout's tab block, on `chrome`, as in herdr-app's `main` layout and the `right` layout. Avoid: card, frame.
- **Sheet margin** — the childless rows `sheet-left-margin`, `sheet-right-margin` and `work-bottom` that show `chrome` around the sheet; the `sheet_margin` option sets them. Avoid: gutter, padding.
- **Program ink** — the black-or-white pane header text that `programInk` mixes against a pane's `program_background`, so the header reads on a full-screen program's own color.

`GLOSSARY.md` holds these four terms only. The words clone, shipped file, hand edit and licence header keep their plain meaning in code and docs.

### Diagrams

Before (dotfiles):

```mermaid
flowchart LR
  look["herdr_app_look_test.rb"] -->|reads| rj["layouts/right.json"]
  look -->|reads| tr["mods/tabs-right"]
  look -->|reads| pr["mods/pane-right"]
  look -->|compares| sh["~/.config/herdr-app shipped files"]
  look -->|reads, stays| th["themes/*.json"]
  pane["herdr_app_pane_right_test.rb"] --> copy["HerdrAppModCopy: scratch node_modules stubs"]
  copy -->|node imports programInk| pr
  pkg["herdr_app_package_test.rb"] -->|git ls-files, check-ignore| rj
  pkg -->|herdr-app check via per-file links| tr
  pkg -->|herdr-app check via per-file links| pr
```

After (this repository):

```mermaid
flowchart LR
  L["test/layout.test.js"] --> H["test/helpers.js"]
  TC["test/tabs_clone.test.js"] --> H
  PC["test/pane_clone.test.js"] --> H
  RP["test/repository.test.js"] --> H
  PC -->|"import programInk via register.js + hooks.js"| ST["test/stubs/{herdr,gpui-kit,gpui-base}.js"]
  H -->|reads| rj["layouts/right.json"]
  H -->|reads| tr["mods/tabs-right/"]
  H -->|reads| pr["mods/pane-right/"]
  H -->|"reads, skip when absent"| sh["~/.config/herdr-app shipped files"]
  H -->|"runs, skip when absent"| cli["herdr-app check"]
  H -->|"GIT_CONFIG_GLOBAL=/dev/null"| git["git ls-files, check-ignore"]
```

### Signatures

JavaScript, ESM. RBS does not apply; each export carries a one-line JSDoc `@type`.

`test/helpers.js` — reads this repository's files and the shipped files, walks a layout tree, rebuilds a clone, runs herdr-app and git:

```js
/** @type {() => object} */ export function layout()                    // fresh JSON.parse of layouts/right.json per call
/** @type {(tree: unknown, id: string) => object | undefined} */ export function findNode(tree, id)
/** @type {(node: object) => string[]} */ export function childIds(node)
/** @type {(tree: unknown) => string[]} */ export function nodeIds(tree)
/** @type {(tree: unknown) => string[]} */ export function modsIn(tree)
/** @type {(mod: string) => string} */ export function modFolder(mod)
/** @type {(mod: string, name: string) => string} */ export function modFile(mod, name)   // fails "no <path>" when absent
/** @type {(path: string) => string} */ export function shippedPath(path)              // under ~/.config/herdr-app
/** @type {(...paths: string[]) => false | string} */ export function unlessShipped(...paths) // for test({ skip }): "no shipped <path>"
/** @type {false | string} */ export const unlessHerdrApp                               // for test({ skip })
/** @type {(folder: string) => { ok: boolean, output: string }} */ export function herdrAppCheck(folder) // HERDR_APP_HOME = mkdtempSync("/tmp/hal"): a short path, for herdr-app's socket under macOS's 104-byte limit
/** @type {(shipped: string, recipe: { header: string, renames: [string, string][], edits: [string | RegExp, string][] }) => string} */
export function cloneOf(shipped, recipe)   // renames with replaceAll; each edit once, asserting a match first ("the shipped mod changed <pattern>: re-clone it"); replacer function; header prepended; throws on a g or y flag
/** @type {(...args: string[]) => { status: number, stdout: string }} */ export function git(...args) // GIT_CONFIG_GLOBAL and GIT_CONFIG_SYSTEM = /dev/null
```

`test/stubs/{herdr,gpui-kit,gpui-base}.js` — export the names `pane-right` imports (`herdr`: panes, props, run, theme, home, layout; `gpui-kit`: View, div, svg, image; `gpui-base`: h_flex). Each function throws `host module <m>.<name> called in a node test`; `View` is an empty class. `test/register.js` and `test/hooks.js` are herdr-space-finder's, unchanged.

Tests and their Ruby origin (look = `herdr_app_look_test.rb`, pane = `herdr_app_pane_right_test.rb`, package = `herdr_app_package_test.rb`):

`test/layout.test.js` — proves `layouts/right.json`; holds `withTheMirrorEdits(shipped)` with the nine numbered mirror edits on the object it receives (each call parses fresh):

1. the root puts the sidebar after the work column — look `test_the_sidebar_is_the_last_child_of_the_root`
2. the root sets no theme — look `test_the_root_theme_is_the_blue_pair`, changed
3. the root paints chrome with main's terminal padding and no divider — look `test_the_root_paints_chrome_with_main_terminal_padding`
4. the layout names space-folders and tabs-right, and no other spaces mod — package `test_the_right_layout_uses_space_folders`
5. the work column holds tabs, work-body, work-bottom — look `test_the_work_column_order`, changed
6. the tabs bar shows the tabs-right clone — look `test_the_tabs_bar_shows_the_cloned_tabs_mod`
7. the sheet holds only the main block — look `test_the_sheet_holds_only_the_main_block`
8. the sheet holds the ported look — look `test_the_sheet_holds_the_ported_look`
9. every pane header shows the pane-right clone — look `test_the_pane_headers_show_the_cloned_pane_mod`
10. the sidebar keeps the space-folders and agents lists — look `test_the_sidebar_keeps_the_space_folders_and_agents_lists`
11. the sidebar holds only the lists — look `test_the_sidebar_holds_only_the_lists`
12. sheet_margin sets the three margins — look `test_sheet_margin_sets_the_three_margins`
13. the authored margins match the default — look `test_the_authored_margins_match_the_default`
14. pane_gaps rounds each pane instead of the sheet — look `test_pane_gaps_rounds_each_pane_instead_of_the_sheet`
15. every option patch names one node that exists once — look `test_every_option_patch_names_one_existing_node`
16. the two options patch disjoint nodes — look `test_the_options_patch_disjoint_nodes`
17. against shipped main.json: equals it after the mirror edits — look `test_the_layout_mirrors_the_shipped_main_layout`, changed edits
18. against shipped main.json: keeps its key order — look `test_the_layout_keeps_the_shipped_key_order`

Dropped: look `test_the_golden_ratio_block_lives_in_the_work_column_not_the_sidebar`.

`test/tabs_clone.test.js` — proves `mods/tabs-right`; holds `HEADER`, `RENAMES` (`mods/sheet-tabs/` and `mods/tabs/win-` to `mods/tabs-right/…`) and `EDITS` (the 17 `TABS_EDITS`, translated):

1. main.js starts with its licence header — new, runs everywhere
2. draws connected tabs from its own feet — look `test_the_cloned_tabs_mod_draws_connected_tabs`
3. keeps no panel state — look `test_the_cloned_tabs_mod_keeps_no_panel_state`
4. against sheet-tabs: main.js is sheet-tabs with the renames, the header and the hand edits — look `test_the_cloned_tabs_mod_differs_from_sheet_tabs_only_in_the_hand_edits`
5. against sheet-tabs: mod.json is sheet-tabs' plus cloned_from sheet-tabs — same Ruby test
6. against sheet-tabs: the other files are sheet-tabs' and the tabs mod's window icons — same Ruby test
7. herdr-app accepts it — look `test_herdr_app_accepts_the_cloned_tabs_mod`

`test/pane_clone.test.js` — proves `mods/pane-right`; holds `HEADER`, `PANE_READ`, the `SHIPPED_PANE_*` literals and `programInkOf(sheetPaneSource)`; imports `{ programInk }` from `../mods/pane-right/main.js` in-process through the resolve hook:

1. main.js starts with its licence header — new, runs everywhere
2. drops its fill and its line under a program — look `test_the_cloned_pane_mod_drops_its_fill_and_line_under_a_program`
3. programInk writes white on a dark program background — pane `test_program_ink_writes_white_on_a_dark_program_background`
4. programInk writes black on a light program background — pane `test_program_ink_writes_black_on_a_light_program_background`
5. programInk keeps the theme colors it does not replace — pane `test_program_ink_keeps_the_theme_colors_it_does_not_replace`
6. against pane: main.js is pane with the rename, the header and the four hand edits — look `test_the_cloned_pane_mod_differs_from_pane_only_in_the_hand_edits`
7. against pane: mod.json is pane's plus cloned_from pane 0.1.20 — same Ruby test
8. against pane: the other files are pane's — same Ruby test
9. herdr-app accepts it — look `test_herdr_app_accepts_the_cloned_pane_mod`

`test/repository.test.js` — proves what the installer links and what a release states:

1. tracks exactly the right layout and the two clones under layouts/ and mods/ — package `test_the_package_holds_only_etiennes_files`, analogue (16 paths)
2. ignores the files herdr-app generates in each clone — package `test_the_generated_mod_files_are_ignored` (tabs-right, pane-right × jsconfig.json, herdr.d.ts, gpui-kit.d.ts)
3. no mod holds a path import — package `test_no_mod_holds_a_path_import`
4. the path import scan names a mod with a path import — package `test_the_import_guard_names_a_mod_with_a_path_import`; the scan (`pathImports(modsRoot)`) and the `PATH_IMPORT` regex are local to this file
5. herdr-app loads every mod through per-file links — package `test_herdr_app_loads_every_mod_through_links`
6. the package version has a changelog section — new

Regex port: a Ruby pattern with `^` or `$` gets the JS `m` flag; Ruby `/m` is JS `s`; Ruby `gsub` with a string is `replaceAll`; `Marshal` deep copy is not needed, because every read parses fresh; `skip` is the `skip` test option.

Licence headers (avoid every word a refute test forbids: `sidebar`, `shared`, `border_b(`, `panel-body`, `syncPanel`, `workspace.panels`, `panelButton`, `localStorage`):

```js
// Tabs bar of the right layout. Cloned from Herdr's sheet-tabs mod (Apache-2.0, see
// LICENSE-APACHE); this copy is changed: no panel code, window icons from its own folder.
```

```js
// Pane header of the right layout. Cloned from Herdr's pane mod (Apache-2.0, see
// LICENSE-APACHE); this copy is changed: program ink, no fill or line under a program.
```

The nine mirror edits (shipped `main.json` to `right.json`): (1) the root's children become the work column with its extras and the authored sidebar; (2) drop `preview`; (3) add `cloned_from`; (4) keep only the `pane_gaps` option and add the authored `sheet_margin`; (5) drop `panel` from each `pane_gaps` patch; (6) drop `hidden` from the first child of `work-body`; (7) the tabs bar shows `tabs-right`; (8) the sheet drops its `panel` child; (9) the main pane header shows `pane-right`.

Not checked: no Steep for JavaScript; ESLint runs through `npm run lint` and lefthook.

### Complexity

- File reads grow with the 16 tracked files and the shipped originals; nothing else grows.
- Subprocesses per run: 2 `herdr-app check` (clone tests), 1 `git ls-files` and 6 `git check-ignore` (repository test 1 and 2), 1 `git ls-files` and 2 `herdr-app check` (repository test 5).
- `programInk`: one in-process import for three tests (Ruby started three node processes).
- Without shipped files and herdr-app (CI later), 11 tests skip (layout 17–18, tabs 4–7, pane 6–9, repository 5); the rest read only repository files.

### Invariants

1. The repository tracks exactly 16 files under `layouts/` and `mods/` — repository test 1.
2. `right.json` has no root `theme` and no `golden-ratio` node — layout tests 2, 5 and 17.
3. Each clone equals its shipped file after the renames, the licence header and the listed hand edits — clone tests 4 to 6 (tabs) and 6 to 8 (pane), which skip without shipped files; the header alone — clone test 1, which always runs.
4. An edit pattern that no longer matches the shipped source fails with "the shipped mod changed <pattern>: re-clone it", also catching a mistranslated regex flag — `cloneOf`.
5. Replacements are literal (`$&`, `$1` never expand) and no edit regex carries `g` or `y` — `cloneOf`.
6. Host code never runs in node — every stub export throws; a missing stub name fails the import.
7. The machine's git config cannot make "ignored" pass — `git()` sets both config variables to `/dev/null`, so only the repository's `.gitignore` counts.
8. No test mutates another test's layout — `layout()` and every shipped read parse per call, so the mirror edits change only their own copy.
9. The `package.json` version has a `## <version>` section in `CHANGELOG.md` — repository test 6.

### Alternatives

- **C. Four artefact test files, one helper module (chosen).** Same shape as herdr-space-finder (`test/helpers.js`, resolve hook); each file reads as a spec of one artefact. Cost: one Ruby test can become several JS tests, so review uses the mapping above instead of a line diff.
- **A. Faithful one-to-one port.** One JS file per Ruby file, Ruby names and order, a line-for-line port of the mod copy helper. Rejected: a 350-line look test with about 20 private helpers, duplicated helpers, and a second stub mechanism beside space-finder's.
- **B. Artefact files with five support modules.** Rejected: five helper files for four test files, more structure than the prior art has.

Two architects ran: faithful port, and organise by what is proven. C combines the second's file split with the prior art's single helper module.

## Design decisions

- The stubs are new and minimal (they throw), not herdr-space-finder's fixture stubs: no test renders a clone.
- `herdr-app check` runs inside `npm test` (skipping without herdr-app), so `lefthook.yml` has the dotfiles remote config and one pre-push job, `npm test`, unlike space-finder's separate check job.
- `package.json` `license` is `MIT AND Apache-2.0`: both licences apply to the published files.
- `CHANGELOG.md` dates `0.1.0` with the date of the implementing commit; the coordinator may correct it when tagging.
- `REVIEW.md` and `.claude/settings.json` are copied from herdr-space-finder, `.claude/settings.json` with the same four allowed commands (`npm test`, `npm run lint`, `npx eslint *`, `herdr-app check *`).
- The two "against sheet-tabs" asset tests also skip unless the shipped `mods/tabs` folder exists.
- `eslint.config.js` ignores `mods/**` and lints `test/` only, as dotfiles' `eslint.config.mjs` already does for these mods (`ignores: ["herdr-app/**/mods/**"]`): the clones keep Herdr's code, including its unused `render(cx)` parameter, and a fix would break the minimal diff. `AGENTS.md` names this in its gotchas.

## Integration points

- herdr-app's loader of `layouts/<name>.json` and `mods/<name>/`, and `herdr-app check`.
- The dotfiles installer's layout entry (`HERDR_APP_LAYOUTS`, coordinator plan), which links `layouts/right.json` and each `mods/*` folder.
- `jankeesvw/herdr-space-folders`, the `space-folders` mod the sidebar names.
- The coordinator's tag and GitHub Release, which read `CHANGELOG.md`'s `0.1.0` section.

## Files that change

All new in this repository:

- `layouts/right.json` — from dotfiles, without root `theme` and the `golden-ratio` node.
- `mods/tabs-right/*`, `mods/pane-right/*` — from dotfiles; each `main.js` gains its licence header.
- `test/register.js`, `test/hooks.js` — from herdr-space-finder.
- `test/stubs/herdr.js`, `test/stubs/gpui-kit.js`, `test/stubs/gpui-base.js` — new throwing stubs.
- `test/helpers.js`, `test/layout.test.js`, `test/tabs_clone.test.js`, `test/pane_clone.test.js`, `test/repository.test.js` — the port.
- `package.json` (`herdr-right-sidebar-layout`, `0.1.0`, `"type": "module"`, `private`, scripts `test` and `lint` as space-finder), `package-lock.json`, `eslint.config.js`, `lefthook.yml`, `.gitignore` (`node_modules/`, `jsconfig.json`, `*.d.ts`, space-finder's `.claude` entries), `.claude/settings.json`.
- `AGENTS.md` (what this is, the `space-folders` dependency, domain, commands, gotchas), `CLAUDE.md` link, `GLOSSARY.md`, `REVIEW.md`, `CHANGELOG.md`, `NOTICE`, `LICENSE`, `LICENSE-APACHE`.

## Order of work

1. Copy `layouts/right.json` and both mod folders unchanged; add `package.json`, `eslint.config.js`, `.gitignore`, `test/register.js`, `test/hooks.js`, the stubs and `test/helpers.js`; write `test/layout.test.js` tests 2 and 5; run them and watch them fail on the copied `theme` and `golden-ratio`.
2. Remove the root `theme` and the `golden-ratio` node; run the two tests green.
3. Port the rest of `test/layout.test.js`; run it green (shipped tests run on this machine).
4. Write the clone header tests; watch them fail; add the two licence headers.
5. Port `test/tabs_clone.test.js` and `test/pane_clone.test.js`; run them. The pane file passes; the tabs comparison fails against `sheet-tabs` 0.1.21. Commit the move.
6. Re-clone `tabs-right`: write `cloneOf(shipped 0.1.21 sheet-tabs, recipe)` to `mods/tabs-right/main.js`, set `cloned_from.version` to `0.1.21`, and copy any changed shipped asset; run the tabs tests and `herdr-app check` green. Commit on its own.
7. Write `test/repository.test.js`; add `CHANGELOG.md`; run it green.
8. Add `lefthook.yml`, `.claude/settings.json`, `AGENTS.md`, `CLAUDE.md`, `GLOSSARY.md`, `REVIEW.md`, `NOTICE`, `LICENSE`, `LICENSE-APACHE`.
9. Run `npm test` and `npm run lint`; re-read the diff.
10. Assertion audit: list every assertion of each in-scope Ruby test (`assert_*`, `refute_*`, `flunk`, the skip conditions) with the JS test and line that carries it; mark the three planned changes (theme, work column, mirror edits) and the dropped golden-ratio test. Any assertion without a home is a defect to fix, not a note. The table goes into the delivery account.
11. Evidence: on this machine, `npm test` with no skipped test; a scratch `HERDR_APP_HOME` with `layouts/right.json` and both mod folders linked from the worktree, `herdr-app check` on both mods; `git status` clean after herdr-app wrote its generated files.

## Risks

- herdr-app updates `main.json`, `sheet-tabs` or `pane`: the mirror or hand-edit tests fail on Etienne's machine. That is the intended signal to backport. The match guard names a pattern only when a pattern disappears; new upstream code shows as a whole-file difference.
- `JSON.parse` orders integer-like keys (`"0"`, `"4"`, `"12"`) ascending, so the key-order test cannot see their source order; both files list them ascending today.
- A translated regex with a wrong flag: caught by `cloneOf`'s match guard, which now also guards the pane edits.
- The 0.1.21 re-clone could trip a refute test (`sidebar`, `shared`, `border_b(`, `panel-body` and the rest) or import a name `gpui-base` no longer exports. Then a new hand edit is needed: that changes the agreed recipe, so the delivery stops and asks Etienne.
- Until the dotfiles change sets the Personal pair in `settings.json`, Etienne's right layout shows his settings theme, else graphite or paper.
- The theme test `test_the_sheet_stands_out_from_the_chrome` does not move; if the dotfiles change deletes it with the look test, the check is lost. The report flags it.

## Proof

- 16 tracked paths → `test/repository.test.js` `tracks exactly the right layout and the two clones under layouts/ and mods/`
- No golden-ratio block → `test/layout.test.js` `the work column holds tabs, work-body, work-bottom`
- No theme → `test/layout.test.js` `the root sets no theme`
- Mirror edits only, shipped key order → `test/layout.test.js` `against shipped main.json: equals it after the mirror edits`, `against shipped main.json: keeps its key order`
- Clones differ only by renames, header and hand edits → `test/tabs_clone.test.js` tests 4–6, `test/pane_clone.test.js` tests 6–8
- Licence header everywhere → `test/tabs_clone.test.js` `main.js starts with its licence header`, `test/pane_clone.test.js` `main.js starts with its licence header`
- Program ink → `test/pane_clone.test.js` `programInk writes white on a dark program background`, `programInk writes black on a light program background`, `programInk keeps the theme colors it does not replace`
- herdr-app accepts both mods, also through links → `test/tabs_clone.test.js` `herdr-app accepts it`, `test/pane_clone.test.js` `herdr-app accepts it`, `test/repository.test.js` `herdr-app loads every mod through per-file links`
- Generated files ignored → `test/repository.test.js` `ignores the files herdr-app generates in each clone`
- No path import → `test/repository.test.js` `no mod holds a path import`, `the path import scan names a mod with a path import`
- Version and changelog → `test/repository.test.js` `the package version has a changelog section`; check: `CHANGELOG.md` `## 0.1.0` lists the layout, both clones, the dropped `theme` and `golden-ratio`, and `space-folders`
- `space-folders` in the docs → check: `grep -n "jankeesvw/herdr-space-folders" AGENTS.md`
- Licences → check: `cmp LICENSE-APACHE ~/Developer/herdr-space-finder/LICENSE-APACHE`; `head -1 LICENSE` is `MIT License`; `NOTICE` names every file under `layouts/` and `mods/` as Apache-2.0
- Every other layout criterion → `test/layout.test.js` tests 1, 3, 4, 6–16
- `npm test`, `npm run lint` pass → check: both commands, exit 0, in the delivery evidence
- The port keeps every in-scope Ruby assertion → check: the assertion audit table (Order of work 10) in the delivery account, with no assertion lacking a JS home
- Invariants 1–9 → the tests named in `### Invariants`

Per changed file:

- `layouts/right.json`: every `test/layout.test.js` test.
- `mods/tabs-right/*`: every `test/tabs_clone.test.js` test.
- `mods/pane-right/*`: every `test/pane_clone.test.js` test.
- `test/helpers.js`: exercised through the four test files; `cloneOf`'s match guard → `test/tabs_clone.test.js` `against sheet-tabs: main.js is sheet-tabs with the renames, the header and the hand edits`; the path-import scan → `the path import scan names a mod with a path import`.

Test setup: no fixtures; the shipped files are herdr-app 0.1.21's; tests read the repository files and, when present, the shipped files under `~/.config/herdr-app/`. `herdrAppCheck` and the link test use a fresh temporary `HERDR_APP_HOME`. The stubs throw on any call.

---
Domain skills applied: software-design, glossary, diagrams, object-oriented-design (helper responsibilities).

## Critique

### Round 1 (claude opus)

- The tabs hand-edit test already fails: herdr-app 0.1.21's `sheet-tabs` changed, so the ported test cannot pass, and the plan treated a herdr-app update only as a future risk → fixed (verified: dotfiles look test 30 runs, 1 failure; Etienne chose to move `tabs-right` unchanged, then re-clone it on `sheet-tabs` 0.1.21 in its own commit; Constraints, In scope, Out of scope, Acceptance criteria, Decisions, Order of work 5–6 and Risks updated)
- `npm run lint` fails on both clones (`'cx' is defined but never used`), and a fix would break the minimal diff → fixed (`eslint.config.js` ignores `mods/**` as dotfiles' `eslint.config.mjs` already does; recorded under Design decisions and in the `AGENTS.md` gotchas)
- `structuredClone` fails ESLint's `no-undef` with space-finder's globals → fixed (no copy: every read parses fresh, so the mirror edits change only their own object; Invariant 8 reworded)
- `TABS_EDITS` has 17 entries, not 18 → fixed (17 everywhere; the licence header counted on its own)
- The Decision "the root theme test" reads as a glossary term, and "removes a mirror edit" is wrong because the count stays nine → fixed (Decision reads "carry the root theme test"; the theme Decision says it shrinks mirror edit 3 to `cloned_from` alone)
- `herdrAppCheck`'s temporary home must be short, as the Ruby tests use `/tmp`, because herdr-app keeps a socket in its home → fixed (the Signatures make the home with mkdtempSync under /tmp/hal)
- The path-import scan and its `PATH_IMPORT` regex have no home in the Signatures → fixed (local to `test/repository.test.js`)
- The refute word list leaves out `workspace.panels` and `panelButton`; the path-import constraint cites herdr-app's docs, which do not say it → fixed (both words listed; the constraint cites dotfiles `test/herdr_app_package_test.rb` lines 80–81)
