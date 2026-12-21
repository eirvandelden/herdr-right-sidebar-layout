// Fails when a pull request removes public surface below a major level. Usage: surface.js <base> <head>
import { PullRequest } from "../semver.js";

const [base, head, ...extra] = process.argv.slice(2);
if (!base || !head || extra.length) {
  process.stderr.write("usage: surface.js <base> <head>\n");
  process.exit(2);
}

try {
  const verdict = new PullRequest({ base, head }).verdict();
  if (verdict.lines.length) process.stdout.write(`${verdict.lines.join("\n")}\n`);
  process.exit(verdict.passed ? 0 : 1);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
