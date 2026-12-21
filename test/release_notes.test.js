// Spec of Release: the next version, the notes and the consumed fragments. Pure, so fragments are built in memory.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { Fragment } from "../script/semver/fragment.js";
import { Release } from "../script/semver/release.js";
import { Version } from "../script/semver/version.js";
import { fragment } from "./semver_fixture.js";

const dir = mkdtempSync(join(tmpdir(), "semver-notes-"));
after(() => rmSync(dir, { recursive: true, force: true }));

const read = (name, text) => {
  writeFileSync(join(dir, name), text);
  return Fragment.read(join(dir, name));
};
const DATE = new Date("2026-03-04T23:59:59Z");
const plan = (fragments, latest = "1.0.0") => Release.plan({ latest: Version.parse(latest), fragments, date: DATE });

test("Release.plan bumps by the highest level", () => {
  const fragments = [read("a.md", fragment("patch")), read("b.md", fragment("minor")), read("c.md", fragment("patch"))];

  assert.equal(plan(fragments).version.toString(), "1.1.0");
});

test("Release.plan bumps a patch without fragments", () => {
  const release = plan([]);

  assert.equal(release.version.toString(), "1.0.1");
  assert.equal(release.notes, "## 1.0.1 - 2026-03-04\n");
});

test("notes list sections in order and number upgrading steps across fragments", () => {
  const first = read("one.md", fragment("minor", "### Fixed\n\n- A bug.\n\n### Added\n\n- A thing."));
  const second = read("two.md", fragment("major", "### Changed\n\n- A break.\n\n### Upgrading\n\n1. Step one.\n   More about it.\n2. Step two."));
  const third = read("three.md", fragment("major", "### Added\n\n- Other.\n\n### Upgrading\n\n1. Step three."));

  const { notes } = plan([first, second, third]);

  assert.equal(
    notes,
    [
      "## 2.0.0 - 2026-03-04",
      "### Added\n\n- A thing.\n- Other.",
      "### Changed\n\n- A break.",
      "### Fixed\n\n- A bug.",
      "### Upgrading\n\n1. Step one.\n   More about it.\n2. Step two.\n3. Step three.",
    ].join("\n\n") + "\n",
  );
});

test("notes use the UTC day", () => {
  const release = Release.plan({ latest: Version.parse("1.0.0"), fragments: [], date: new Date("2026-03-04T23:30:00-05:00") });

  assert.match(release.notes, /^## 1\.0\.1 - 2026-03-05\n/);
});

test("consumed lists the fragment paths", () => {
  const first = read("x.md", fragment("patch"));

  assert.deepEqual(plan([first]).consumed, [join(dir, "x.md")]);
});
