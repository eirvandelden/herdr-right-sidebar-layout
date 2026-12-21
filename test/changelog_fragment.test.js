// Spec of Fragment: every refusal names the file, and what a valid one exposes.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { Invalid } from "../script/semver/errors.js";
import { Fragment } from "../script/semver/fragment.js";
import { fragment } from "./semver_fixture.js";

const dir = mkdtempSync(join(tmpdir(), "semver-fragment-"));
after(() => rmSync(dir, { recursive: true, force: true }));

let count = 0;
function write(text) {
  count += 1;
  const path = join(dir, `f${count}.md`);
  writeFileSync(path, text);
  return path;
}

function refuses(text, pattern) {
  const path = write(text);
  assert.throws(() => Fragment.read(path), (error) => error instanceof Invalid && error.message.startsWith(`${path}: `) && pattern.test(error.message), text);
}

test("Fragment.read exposes a valid fragment", () => {
  const path = write(fragment("minor", "### Added\n\n- A.\n\n### Fixed\n\n- B.", "overrides:\n  layout: because\n"));

  const read = Fragment.read(path);

  assert.equal(String(read.level), "minor");
  assert.deepEqual(read.sections, { Added: "- A.", Fixed: "- B." });
  assert.deepEqual(read.overrides, { layout: "because" });
  assert.equal(read.path, path);
  assert.deepEqual(read.upgradingSteps, []);
});

test("Fragment.read refuses an unknown level", () => refuses(fragment("huge"), /unknown level "huge"/));
test("Fragment.read refuses a missing level", () => refuses("---\nother: 1\n---\n\n### Added\n\n- A.\n", /unknown level/));
test("Fragment.read refuses no front matter", () => refuses("### Added\n\n- A.\n", /no front matter/));
test("Fragment.read refuses front matter that is not a mapping", () => refuses("---\njust text\n---\n\n### Added\n\n- A.\n", /not a mapping/));
test("Fragment.read refuses front matter outside the subset", () => refuses("---\nlevel: &x patch\n---\n\n### Added\n\n- A.\n", /line 1: an anchor/));
test("Fragment.read refuses text before the first heading", () => refuses("---\nlevel: patch\n---\n\nIntro.\n\n### Added\n\n- A.\n", /text before the first ### heading/));
test("Fragment.read refuses no section", () => refuses("---\nlevel: patch\n---\n", /at least one section/));
test("Fragment.read refuses a repeated section", () => refuses(fragment("patch", "### Added\n\n- A.\n\n### Added\n\n- B."), /section Added appears twice/));
test("Fragment.read refuses an unknown section", () => refuses(fragment("patch", "### Removed\n\n- A."), /unknown section Removed/));
test("Fragment.read refuses Upgrading below major", () => refuses(fragment("minor", "### Upgrading\n\n1. Do it."), /belongs to a major fragment/));
test("Fragment.read refuses major without numbered steps", () => refuses(fragment("major", "### Changed\n\n- A."), /needs numbered ### Upgrading steps/));
test("Fragment.read refuses a stray line in Upgrading", () => refuses(fragment("major", "### Upgrading\n\n1. Do it.\nstray"), /not a numbered step/));
test("Fragment.read refuses an unknown override rule", () => refuses(fragment("minor", "### Changed\n\n- A.", "overrides:\n  nonsense: because\n"), /unknown rule id nonsense/));
test("Fragment.read refuses an override without a reason", () => refuses(fragment("minor", "### Changed\n\n- A.", "overrides:\n  layout:\n"), /override layout has no reason/));
test("Fragment.read refuses overrides that are not a mapping", () => refuses(fragment("minor", "### Changed\n\n- A.", "overrides: nope\n"), /overrides must map/));

test("Fragment.read keeps indented continuation lines of a step", () => {
  const path = write(fragment("major", "### Upgrading\n\n1. First.\n   Continued.\n2. Second."));

  assert.deepEqual(Fragment.read(path).upgradingSteps, ["First.\n   Continued.", "Second."]);
});
