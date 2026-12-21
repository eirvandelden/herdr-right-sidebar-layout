// Spec of Shell: it returns output, throws Failed with the output, and runs with the given environment.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Failed } from "../script/semver/errors.js";
import { Shell } from "../script/semver/shell.js";

test("Shell#call returns the output", () => {
  assert.equal(new Shell().call(["node", "-e", "process.stdout.write('hi')"]), "hi");
});

test("Shell#call throws Failed with the output when the command fails", () => {
  const command = ["node", "-e", "console.error('boom'); process.exit(3)"];

  assert.throws(() => new Shell().call(command), (error) => error instanceof Failed && error.message.includes("boom"));
});

test("Shell#call throws Failed when the program is missing", () => {
  assert.throws(() => new Shell().call(["no-such-program-here"]), Failed);
});

test("Shell#call runs with the given environment", () => {
  const shell = new Shell(process.cwd(), { env: { PATH: process.env.PATH, SEMVER_PROBE: "yes" } });

  assert.equal(shell.call(["node", "-e", "process.stdout.write(process.env.SEMVER_PROBE + String(process.env.HOME))"]), "yesundefined");
});
