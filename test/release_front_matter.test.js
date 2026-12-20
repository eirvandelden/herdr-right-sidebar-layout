// Spec of safeLoad: the YAML subset a fragment uses, and a line-numbered refusal of everything else.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Invalid } from "../script/semver/errors.js";
import { safeLoad } from "../script/semver/front_matter.js";

const refused = (text, pattern) => assert.throws(() => safeLoad(text), (error) => error instanceof Invalid && pattern.test(error.message), text);

test("safeLoad reads a block mapping", () => {
  assert.deepEqual(safeLoad("level: minor\nother: thing"), { level: "minor", other: "thing" });
});

test("safeLoad reads a nested overrides mapping", () => {
  assert.deepEqual(safeLoad("level: minor\noverrides:\n  layout: a reason\n  mod: another"), { level: "minor", overrides: { layout: "a reason", mod: "another" } });
});

test("safeLoad reads a flow mapping", () => {
  assert.deepEqual(safeLoad("overrides: {layout: \"a, reason\", mod: 'it''s'}"), { overrides: { layout: "a, reason", mod: "it's" } });
  assert.deepEqual(safeLoad("overrides: {}"), { overrides: {} });
});

test("safeLoad reads quoted and plain scalars", () => {
  const loaded = safeLoad('a: "x \\"y\\" \\\\"\nb: \'z\'\nc: true\nd: 12\ne: 1.5\nf: ~\ng:\nh: plain text\ni: "# not a comment"');

  assert.deepEqual(loaded, { a: 'x "y" \\', b: "z", c: true, d: 12, e: 1.5, f: null, g: null, h: "plain text", i: "# not a comment" });
});

test("safeLoad ignores comments", () => {
  assert.deepEqual(safeLoad("# top\nlevel: patch # trailing\n\n"), { level: "patch" });
});

test("safeLoad gives null for an empty document", () => {
  assert.equal(safeLoad(""), null);
  assert.equal(safeLoad("# only a comment\n"), null);
});

test("safeLoad gives a scalar for a document that is one", () => {
  assert.equal(safeLoad("just text"), "just text");
});

test("safeLoad refuses an anchor, an alias, a tag and a block scalar, with the line number", () => {
  refused("a: 1\nb: &x 1", /^line 2: an anchor/);
  refused("a: *x", /^line 1: an alias/);
  refused("a: !!str 1", /^line 1: a tag/);
  refused("a: |\n  text", /^line 1: a block scalar/);
  refused("a: >\n  text", /^line 1: a block scalar/);
});

test("safeLoad refuses a multi-line flow mapping, a flow sequence and a sequence", () => {
  refused("a: {b: 1,\n  c: 2}", /^line 1: a multi-line flow mapping/);
  refused("a: [1, 2]", /^line 1: a flow sequence/);
  refused("a:\n  - 1", /^line 2: a sequence inside a mapping/);
  refused("- 1", /^line 1: a sequence/);
});

test("safeLoad refuses nesting deeper than one mapping", () => {
  refused("a:\n  b:\n    c: 1", /^line 3: nesting deeper/);
  refused("a:\n  b: 1\n    c: 2", /^line 3: nesting deeper/);
  refused("a: {b: {c: 1}}", /^line 1: nesting deeper/);
});

test("safeLoad refuses a tab, a duplicate key and a stray indent", () => {
  refused("a:\n\tb: 1", /^line 2: tab indentation/);
  refused("a: 1\nb: 2\na: 3", /^line 3: duplicate key a/);
  refused("a:\n  b: 1\n  b: 2", /^line 3: duplicate key b/);
  refused("a: 1\n  b: 2", /^line 2: unexpected indentation/);
  refused("a: {b: 1, b: 2}", /^line 1: duplicate key b/);
});

test("safeLoad refuses a line that is no key and value pair, and a bad quote", () => {
  refused("a: 1\nnot a pair", /^line 2: expected a key: value/);
  refused('a: "open', /^line 1: unterminated/);
  refused('a: "x" y', /^line 1: text after/);
  refused('a: "\\n"', /^line 1: unsupported escape/);
});
