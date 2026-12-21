---
level: patch
---

### Changed

- Each merge to `main` now releases a version: a commit `Release X.Y.Z`, a tag `X.Y.Z` and a GitHub Release. Pull requests describe their change in a fragment in `changelog.d/`, and a check refuses a removal of a layout, a mod, a layout option or a choice below a major level. The layout and the mods do not change.
