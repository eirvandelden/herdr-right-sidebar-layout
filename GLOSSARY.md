# Glossary

- **Fragment** — one pull request's changelog entry, `changelog.d/<branch-slug>.md`: front matter with a `level` and optional `overrides`, then `###` sections. Avoid: changeset.
- **Level** — `patch`, `minor` or `major`, ranked in that order. A release bumps by the highest pending fragment level, `patch` when there is none.
- **Mirror edit** — one listed difference between `layouts/right.json` and the shipped `main.json` it was cloned from; `test/layout.test.js` applies the list to compare both files.
- **Override** — a fragment entry `<rule id>: <reason>` that accepts a removal of that rule's public surface below `major`.
- **Program ink** — the black-or-white pane header text that `programInk` mixes against a pane's `program_background`, so the header reads on a full-screen program's own color.
- **Public surface** — the names an install depends on: each layout, each mod folder, each layout option and each option choice value. Written `rule:name`, such as `option:right.sheet_margin`.
- **Reconcile** — giving each release commit that lacks its tag or GitHub Release the missing pieces, oldest first.
- **Release commit** — the bot commit `Release X.Y.Z` on `main` that stamps the version and the changelog and deletes the fragments it used. Avoid: bump commit.
- **Sheet** — the rounded `sheet` row in the `background` color that holds a layout's tab block, on `chrome`, as in herdr-app's `main` layout and the `right` layout. Avoid: card, frame.
- **Sheet margin** — the childless rows `sheet-left-margin`, `sheet-right-margin` and `work-bottom` that show `chrome` around the sheet; the `sheet_margin` option sets them. Avoid: gutter, padding.
- **Stamped paths** — `package.json`, `package-lock.json` and `CHANGELOG.md`; with the deleted fragments, the only paths a release commit may change.
- **Surface rule** — one named extractor of public surface: `layout`, `mod`, `option`, `choice`. Its id is what an override names.
