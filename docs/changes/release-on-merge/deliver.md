# Delivery account: release-on-merge

## Behaviour delivered

- Each merge to `main` releases a version: a commit `Release X.Y.Z`, a tag `X.Y.Z` (no `v` prefix) and a GitHub Release whose notes are the new `CHANGELOG.md` section. `.github/workflows/release.yml` runs `script/semver/bin/release.js`, a Node port (built-ins only) of the semver tool in `eirvandelden/MVPA.css`.
- A pull request adds a fragment `changelog.d/<branch-slug>.md` with a `level` (`patch`, `minor`, `major`). The release bumps by the highest pending level, `patch` without one. It stamps `package.json` and both versions in `package-lock.json`, writes the section, and deletes the fragments it used.
- `.github/workflows/surface.yml` runs on each pull request and refuses:
  - an invalid fragment, with the file named;
  - any change to a pending fragment but an add (edit, delete, rename, symlink);
  - a non-`.md` file in `changelog.d/`;
  - a removal of a layout, mod, layout option or option choice below `major`, unless an override gives a reason.
- The release job installs and runs no npm package, masks the encoded token, and pins its actions to commits (Etienne's decision in review round 1).

## Evidence

- Local release trials against a bare scratch origin with a `gh` stub and an `npm` stub that fails:
  - a merge on `0.1.0` with a minor and a patch fragment (one named `café.md`) released `0.2.0`, with commit, tag, both version files, the changelog section, all fragments deleted and one `gh release create`;
  - `npm` was called 0 times;
  - a second run printed `nothing to release`.
- Surface trials: a symlinked, renamed or stray changelog file and a minor mod removal each exit 1 with a message naming the file or rule; `café.md` passes; the check reads fragments at `head` from another checkout.
- `bin/release.js` refuses outside GitHub Actions (exit 1).
- The test fixture leaves the shared `.git/config` byte-identical when `npm test` runs with `GIT_DIR` set, as in the pre-push hook.

## Check results

- `npm test`: 177 pass, 0 fail, 0 skipped.
- `npm run lint`: clean.
- `node script/semver/bin/surface.js origin/main HEAD`: exit 0.
- The repository has no Brakeman or Bundler Audit (no Ruby).

## Review outcome

Five Claude reviewer rounds (no Codex: `Codex: no`).

- Round 1: one Important (the write token reached npm code through `/proc/<pid>/environ`), fixed by dropping npm from the release job, Etienne's choice; five nits fixed.
- Round 2: one Important (a rename to `.txt` passed), fixed with `--no-renames`; one plan nit fixed.
- Round 3: one Important (a symlink type change passed), fixed with `--diff-filter=a`.
- Round 4: three nits fixed (unquoted paths, first-parent release points, pinned actions).
- Round 5: clean.

## Limitations

- The release run on GitHub is proven only after the first merge. The first run after this merge should release `0.1.1`.
- No workflow runs `npm test` or lint on GitHub; the lefthook pre-push hook runs them. A separate `ci-on-pull-requests` change is proposed.
- `main` has no branch protection, so a red Surface check can still merge.
- Incident during implement: a test run wrote `core.bare=true` and `core.hooksPath=/dev/null` into the shared `.git/config`. Etienne approved the repair on 2026-12-21, and the fixture now drops every `GIT_*` variable.
