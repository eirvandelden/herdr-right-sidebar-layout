# Changelog fragments

Each pull request adds one fragment: `changelog.d/<branch-slug>.md`. A merge to `main` releases a version, takes the highest `level` of all pending fragments, and deletes them. A merge without a fragment releases a patch with an empty section.

Never edit `CHANGELOG.md` or the version in `package.json` by hand. Never edit or delete a fragment that is already on `main`.

## Format

```markdown
---
level: minor
---

### Added

- The new thing, in one line.

### Fixed

- The bug that is gone.
```

- `level` is `patch`, `minor` or `major`: the size of the change as an install sees it.
- Sections are `### Added`, `### Changed`, `### Fixed` and `### Upgrading`, each at most once. Nothing comes before the first heading.
- `### Upgrading` belongs to `level: major` only, and a major fragment needs it: numbered steps (`1. `), with indented lines to continue a step.
- A fragment ends in `.md`. The `Surface` check refuses any other new file in `changelog.d/`, because the release reads only `.md` fragments.

## Removing public surface

The public surface is what an install depends on: each layout, each mod folder, each layout option and each option choice. The `Surface` check fails a pull request that removes one below `level: major`.

To accept a removal without a major release, name the rule and say why:

```markdown
---
level: minor
overrides: {mod: "folded into tabs-right"}
---
```

The rule ids are:

- `layout`: a file in `layouts/`, such as `right`.
- `mod`: a folder in `mods/`, such as `tabs-right`.
- `option`: a key of a layout's `options`, such as `right.sheet_margin`.
- `choice`: a choice value of an option, such as `right.sheet_margin=4`.

An override covers only its own rule. Removing or renaming a layout also removes its options and their choices, so the fragment needs all three:

```markdown
---
level: minor
overrides: {layout: "renamed right to sidebar-right", option: "moved with the layout", choice: "moved with the layout"}
---
```

Front matter takes a small subset of YAML: `key: value` lines, one nested mapping under `overrides`, a one-line `{rule: "reason"}`, quotes and `#` comments. Anything else is refused.
