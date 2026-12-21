# Changelog

All notable changes to this project are in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org/).

A release is a tag `X.Y.Z` and a GitHub Release that holds its section below. The release workflow makes both when a pull request merges; `changelog.d/README.md` says how to describe a change.

## 0.1.1 - 2026-12-21

### Changed

- Each merge to `main` now releases a version: a commit `Release X.Y.Z`, a tag `X.Y.Z` and a GitHub Release. Pull requests describe their change in a fragment in `changelog.d/`, and a check refuses a removal of a layout, a mod, a layout option or a choice below a major level. The layout and the mods do not change.

## 0.1.0 - 2026-12-15

### Added

- The `right` layout, in `layouts/right.json`: the sidebar on the right, and a rounded sheet on the chrome that holds the tabs and the panes.
- The `tabs-right` mod, cloned from Herdr's `sheet-tabs` mod (0.1.21), in `mods/tabs-right/`: connected tabs from their own feet, window icons from its own folder, no panel code. Hidden tabs fade and get "more" buttons, as in `sheet-tabs` 0.1.21.
- The `pane-right` mod, cloned from Herdr's `pane` mod (0.1.20), in `mods/pane-right/`: a header that writes black or white on a full-screen program's own color, and keeps no fill or line under a program.
- The `sheet_margin` and `pane_gaps` options.
- Licences: MIT for the code, Apache-2.0 for every file under `layouts/` and `mods/`, which are copies of Herdr's files (see `NOTICE`).

### Notes

- The layout names no `theme` and has no `golden-ratio` block, so an install shows its own `settings.json` theme.
- The sidebar needs the `space-folders` mod from [jankeesvw/herdr-space-folders](https://github.com/jankeesvw/herdr-space-folders).
