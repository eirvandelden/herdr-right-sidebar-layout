// The two error kinds of the tool. Ports Semver::Fragment::Invalid and Semver::Shell::Failed.
// A module of their own avoids an import cycle between level.js and fragment.js.

/** A fragment, a level or its front matter is not valid. */
export class Invalid extends Error {
  constructor(message) {
    super(message);
    this.name = "Invalid";
  }
}

/** A command failed. */
export class Failed extends Error {
  constructor(message) {
    super(message);
    this.name = "Failed";
  }
}
