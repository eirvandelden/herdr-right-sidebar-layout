// Releases what merged. Runs only on GitHub Actions: it resets the checked-out branch and pushes.
import { Repository } from "../semver.js";

if (process.env.GITHUB_ACTIONS !== "true") {
  process.stderr.write("script/semver/bin/release.js runs only on GitHub Actions; it resets the branch and pushes.\n");
  process.exit(1);
}

try {
  const released = new Repository().publish();
  process.stdout.write(released ? `released ${released}\n` : "nothing to release\n");
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exit(1);
}
