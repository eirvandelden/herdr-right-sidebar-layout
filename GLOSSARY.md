# Glossary

- **Mirror edit** — one listed difference between `layouts/right.json` and the shipped `main.json` it was cloned from; `test/layout.test.js` applies the list to compare both files.
- **Program ink** — the black-or-white pane header text that `programInk` mixes against a pane's `program_background`, so the header reads on a full-screen program's own color.
- **Sheet** — the rounded `sheet` row in the `background` color that holds a layout's tab block, on `chrome`, as in herdr-app's `main` layout and the `right` layout. Avoid: card, frame.
- **Sheet margin** — the childless rows `sheet-left-margin`, `sheet-right-margin` and `work-bottom` that show `chrome` around the sheet; the `sheet_margin` option sets them. Avoid: gutter, padding.
