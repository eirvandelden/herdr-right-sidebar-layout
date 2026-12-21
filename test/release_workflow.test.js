// The release workflow is the only place that pushes to main, so its safety settings are pinned here.
// There is no YAML parser, so the tests read the files as text with line-anchored patterns. A harmless
// reformat fails them; that fails closed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ROOT } from "./helpers.js";

const read = (name) => readFileSync(join(ROOT, ".github/workflows", name), "utf8");
const RELEASE = read("release.yml");
const SURFACE = read("surface.yml");

// The text of each step: from its "      - " line to the next one.
const stepsOf = (text) => text.split(/^ {6}- /m).slice(1);
const stepRunning = (text, command) => stepsOf(text).find((step) => step.includes(command));
const stepUsing = (text, action) => stepsOf(text).find((step) => step.startsWith(`uses: ${action}`));

test("the release runs one at a time", () => {
  assert.match(RELEASE, /^concurrency:\n {2}group: release\n {2}cancel-in-progress: false\n/m);
});

test("the release checks out main with history and tags", () => {
  const checkout = stepUsing(RELEASE, "actions/checkout");

  assert.match(checkout, /^ {10}ref: main$/m);
  assert.match(checkout, /^ {10}fetch-depth: 0$/m);
  assert.match(checkout, /^ {10}fetch-tags: true$/m);
  assert.ok(!RELEASE.includes("github.sha"));
});

test("the release uses only the github token", () => {
  assert.deepEqual([...new Set([...RELEASE.matchAll(/secrets\.(\w+)/g)].map((match) => match[1]))], ["GITHUB_TOKEN"]);
  assert.match(RELEASE, /^ {4}permissions:\n {6}contents: write\n(?= {4}steps:)/m);
  assert.equal(RELEASE.match(/^\s*permissions:/gm).length, 1);
});

test("the token reaches only the release step", () => {
  const envLines = RELEASE.split("\n").filter((line) => /^\s*env:/.test(line));
  const release = stepRunning(RELEASE, "script/semver/bin/release.js");

  assert.equal(envLines.length, 1, "one env block, in the release step");
  assert.match(release, /^ {8}env:\n {10}GH_TOKEN: \$\{\{ secrets\.GITHUB_TOKEN \}\}$/m);
  assert.ok(!/^ {4}env:/m.test(RELEASE), "a job-level env gives every step the write token");
});

test("the checkout keeps no credentials for later steps", () => {
  const checkout = stepUsing(RELEASE, "actions/checkout");

  assert.match(checkout, /^ {10}persist-credentials: false$/m);
});

test("the token never sits in the remote url", () => {
  const release = stepRunning(RELEASE, "script/semver/bin/release.js");

  assert.ok(!RELEASE.includes("remote set-url"));
  assert.ok(!/@github\.com/.test(RELEASE));
  assert.match(release, /export GIT_CONFIG_KEY_0="http\.https:\/\/github\.com\/\.extraheader"/);
  assert.match(release, /export GIT_CONFIG_VALUE_0="AUTHORIZATION: basic \$\{credentials\}"/);
});

test("the encoded token is masked in the log", () => {
  const release = stepRunning(RELEASE, "script/semver/bin/release.js");

  assert.match(release, /echo "::add-mask::\$\{credentials\}"\n(?=[\s\S]*export GIT_CONFIG_VALUE_0)/);
});

test("the release job runs no npm code beside the write token", () => {
  assert.ok(!/\bnpm\b/.test(RELEASE), "npm in the release job can read the token from its parent's environment");
});

test("every action is first-party or pinned to a commit", () => {
  const actions = [...(RELEASE + SURFACE).matchAll(/^\s+- uses: (\S+)/gm)].map((match) => match[1]);

  assert.ok(actions.length >= 4);
  for (const action of actions) assert.ok(/^actions\//.test(action) || /@[0-9a-f]{40}$/.test(action), `${action} is a mutable third-party reference`);
});

test("every action in the release job is pinned to a commit", () => {
  const actions = [...RELEASE.matchAll(/^\s+- uses: (\S+)/gm)].map((match) => match[1]);

  assert.ok(actions.length >= 2);
  for (const action of actions) assert.match(action, /@[0-9a-f]{40}$/, `${action} gets the write token as its default token input`);
});

test("the release runs the script on a push to main", () => {
  assert.match(RELEASE, /^on:\n {2}push:\n {4}branches: \[main\]\n {2}workflow_dispatch:\n/m);
  assert.ok(stepRunning(RELEASE, "node script/semver/bin/release.js"));
});

test("the surface workflow only reads the repository", () => {
  assert.match(SURFACE, /^permissions:\n {2}contents: read\n/m);
  assert.equal(SURFACE.match(/^\s*permissions:/gm).length, 1);
  assert.ok(!/secrets\./.test(SURFACE));
  assert.match(SURFACE, /^ {2}pull_request:$/m);
  assert.ok(stepRunning(SURFACE, 'node script/semver/bin/surface.js "origin/${BASE_REF}" HEAD'));
});

test("the surface workflow passes the base branch through the environment", () => {
  const check = stepRunning(SURFACE, "script/semver/bin/surface.js");

  assert.match(check, /^ {8}env:\n {10}BASE_REF: \$\{\{ github\.base_ref \}\}$/m);
  assert.ok(!/^ {8}run:.*\$\{\{/m.test(check), "an expression in run: is pasted into the shell script");
});
