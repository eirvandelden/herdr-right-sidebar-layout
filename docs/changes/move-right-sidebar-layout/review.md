# Review: move-right-sidebar-layout

## Round 1 — 2026-12-16T08:33Z — ecf289b

Checked: `npm test` 40 pass, 0 skip, 0 fail on herdr-app 0.1.21; `npm run lint` exit 0. Every acceptance criterion has its Proof test or check, and every test the Proof names exists. The assertion audit against `herdr_app_look_test.rb`, `herdr_app_pane_right_test.rb` and the in-scope `herdr_app_package_test.rb` tests finds a JS home for every assertion, apart from the three planned changes and the dropped golden-ratio test. The 17 tabs edits keep Ruby's flags (`^` becomes `m`, Ruby `/m` becomes `s`). No Important finding.

- [ ] Nit: `pathImports` calls `readdirSync(folder, { recursive: true })` on every entry of `mods/`, so a stray file such as a Finder `.DS_Store` in `mods/` makes "no mod holds a path import" (and the pre-push `npm test`) fail with ENOTDIR; the Ruby original globbed and returned nothing for a file. Filter to directories first — `test/repository.test.js:26` → fixed (Skip stray files beside the mod folders in the path import scan)
- [ ] Nit: `NOTICE` says the code is MIT and names three Apache-2.0 files, but the 13 SVGs under `mods/` are byte copies of Herdr's shipped assets and so read as MIT too. Name them, or say that every file copied from Herdr keeps Apache-2.0. The plan agreed on three files, so this needs Etienne's call — `NOTICE:3` → fixed (Name every file copied from Herdr in NOTICE)
- [ ] Nit: `module.register()` prints a DEP0205 deprecation warning on Node 26 in every test file run; `module.registerHooks()` is the replacement. The file is copied unchanged from herdr-space-finder, so fix both together or leave it — `test/register.js:3` → dismissed: the plan copies test/register.js unchanged from herdr-space-finder; registerHooks needs synchronous hooks, so the switch belongs in one follow-up for both repositories, named in the delivery account
- [ ] Nit: `ROOT` is a public export of `test/helpers.js` that `### Signatures` does not sign, and it has no JSDoc `@type` as the plan requires of each export — `test/helpers.js:9` → fixed (Sign the ROOT export of the test helpers)

## Round 2 — 2026-12-16T09:10Z — b46cf66

Checked: `npm test` 41 pass, 0 skip, 0 fail on herdr-app 0.1.21; `npm run lint` exit 0. The three round 1 fixes hold. The new test "the path import scan passes over a stray file beside the mod folders" covers the ENOTDIR case. `ROOT` now has its JSDoc `@type`. The plan's `### Signatures` still lists no `ROOT`, but it is a constant, not a method, so this is no finding. NOTICE's claims are true: the 11 SVGs are byte-equal to the shipped `sheet-tabs`, `tabs` and `pane` assets, and each `mod.json` differs from the shipped one only by `cloned_from`. No Important finding.

- [ ] Nit: The NOTICE fix left two texts behind. `CHANGELOG.md` still says "Apache-2.0 for the three files cloned from Herdr", but NOTICE now gives Apache-2.0 to every file under `layouts/` and `mods/`. The plan's acceptance criterion still says "the three files cloned from Herdr keep Apache-2.0". Change the changelog line to match NOTICE, and note the change in the plan's Review notes — `CHANGELOG.md:15` → fixed (Match the changelog licence line to NOTICE)

## Round 3 — 2026-12-16T08:37Z — 7ba8586

Checked: `npm test` 41 pass, 0 skip, 0 fail on herdr-app 0.1.21; `npm run lint` exit 0. The only change since round 2 is the `CHANGELOG.md` licence line, and it now matches `NOTICE`. `AGENTS.md`, `package.json` and both `main.js` headers agree with `NOTICE`. No Important finding.

- [ ] Nit: Round 2's fix did half of what it asked. The plan still promises the old licence scope: its acceptance criterion says "`NOTICE` says the code is MIT and the three files cloned from Herdr keep Apache-2.0", and its Proof check says "`NOTICE` names the three Apache-2.0 files". `NOTICE` now gives Apache-2.0 to every file under `layouts/` and `mods/`, and `## Decisions` does not record that change. Round 1 said this scope change needs Etienne's call. Update both lines, add a Decisions entry with the reason (the SVGs and `mod.json` files are byte copies of Herdr's files), and name the change in the pull request body so Etienne sees it — `docs/changes/move-right-sidebar-layout/plan.md:70`, `docs/changes/move-right-sidebar-layout/plan.md:334` → fixed (docs: record the NOTICE licence scope in the plan)

## Round 4 — 2026-12-16T08:40Z — d560934

Checked: `npm test` 41 pass, 0 skip, 0 fail on herdr-app 0.1.21; `npm run lint` exit 0. The only change since round 3 is the plan. Its acceptance criterion, its Proof check and a new `## Decisions` entry now give Apache-2.0 to every file under `layouts/` and `mods/`, and that matches `NOTICE`, `CHANGELOG.md` and the 11 SVGs plus two `mod.json` files on disk. The Bugs, Security and Design passes find nothing new. One item stays for `deliver`: round 3 asked that the pull request body name the licence scope change so Etienne sees it. No Important finding and no nit.
