// Repository-specific: the files a release stamps and how. Unlike MVPA.css, a release runs no checks: they need
// npm packages, and no third-party code may run beside the write token.

export const VERSION_PATH = "package.json";
export const VERSION_PATHS = ["package.json", "package-lock.json"];
export const CHANGELOG_PATH = "CHANGELOG.md";
export const PATHS = [...VERSION_PATHS, CHANGELOG_PATH];

const dump = (data) => JSON.stringify(data, null, 2) + "\n";

/** @type {(source: string) => string} */
export function versionIn(source) {
  return String(JSON.parse(source).version ?? "");
}

/** @type {(source: string, version: import("./version.js").Version) => string} throws RangeError */
export function versionSource(source, version) {
  const data = JSON.parse(source);
  // Refuse to reformat a file or to stamp one whose root versions disagree.
  if (dump(data) !== source) throw new RangeError("the file is not in the JSON format npm writes, so it will not be stamped");
  const root = data.packages?.[""];
  if (root && root.version !== data.version) throw new RangeError("the root versions of the lock file disagree");
  data.version = version.toString();
  if (root) root.version = version.toString();
  return dump(data);
}

/** @type {(text: string, release: import("./release.js").Release) => string} throws RangeError */
export function changelogText(text, release) {
  const heading = `## ${release.version}`;
  if (text.split("\n").some((line) => line === heading || line.startsWith(`${heading} `))) {
    throw new RangeError(`${heading} already has a section`);
  }
  const first = text.search(/^## \d/m);
  if (first === -1) throw new RangeError("no release heading in the changelog");
  return `${text.slice(0, first)}${release.notes}\n${text.slice(first)}`;
}
