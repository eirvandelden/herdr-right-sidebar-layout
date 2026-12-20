// Parses the YAML subset a fragment's front matter uses and refuses the rest. Stands in for YAML.safe_load.
// Supported: a top-level block mapping, one nested block mapping (two spaces), a one-line flow mapping,
// comments, quoted and plain scalars. Duplicate keys are refused, which Psych does not do.
import { Invalid } from "./errors.js";

const KEY = /^([A-Za-z0-9_.-]+|"[^"\n]*"|'[^'\n]*')[ ]*:(?:[ ]+(.*))?$/;
const REFUSED_START = { "&": "an anchor", "*": "an alias", "!": "a tag", "|": "a block scalar", ">": "a block scalar" };

const fail = (line, message) => new Invalid(`line ${line}: ${message}`);

// Drops a trailing comment: a # at the start or after a space, outside quotes.
function withoutComment(text) {
  let quote = null;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (quote) {
      if (char === "\\" && quote === '"') at += 1;
      else if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      if (at === 0 || /[\s:,{[]/.test(text[at - 1])) quote = char;
    } else if (char === "#" && (at === 0 || /\s/.test(text[at - 1]))) {
      return text.slice(0, at).trimEnd();
    }
  }
  return text.trimEnd();
}

function doubleQuoted(text, line) {
  let result = "";
  for (let at = 1; at < text.length; at += 1) {
    const char = text[at];
    if (char === '"') return finish(result, text.slice(at + 1), line);
    if (char !== "\\") result += char;
    else if (text[at + 1] === '"' || text[at + 1] === "\\") result += text[(at += 1)];
    else throw fail(line, "unsupported escape in a double-quoted scalar");
  }
  throw fail(line, "unterminated double-quoted scalar");
}

function singleQuoted(text, line) {
  let result = "";
  for (let at = 1; at < text.length; at += 1) {
    if (text[at] !== "'") result += text[at];
    else if (text[at + 1] === "'") result += text[(at += 1)];
    else return finish(result, text.slice(at + 1), line);
  }
  throw fail(line, "unterminated single-quoted scalar");
}

function finish(value, rest, line) {
  if (rest.trim() !== "") throw fail(line, "text after a quoted scalar");
  return value;
}

// YAML 1.2 core schema for a plain scalar.
function plain(text) {
  if (/^(null|Null|NULL|~)?$/.test(text)) return null;
  if (/^(true|True|TRUE)$/.test(text)) return true;
  if (/^(false|False|FALSE)$/.test(text)) return false;
  if (/^[-+]?[0-9]+$/.test(text)) return Number(text);
  if (/^[-+]?(\.[0-9]+|[0-9]+(\.[0-9]*)?)([eE][-+]?[0-9]+)?$/.test(text)) return Number(text);
  return text;
}

function scalar(text, line) {
  const first = text[0];
  if (REFUSED_START[first]) throw fail(line, `${REFUSED_START[first]} is not supported`);
  if (first === "[") throw fail(line, "a flow sequence is not supported");
  if (first === '"') return doubleQuoted(text, line);
  if (first === "'") return singleQuoted(text, line);
  return plain(text);
}

function keyOf(raw) {
  return /^["']/.test(raw) ? raw.slice(1, -1) : raw;
}

// Splits on commas outside quotes.
function flowItems(inner) {
  const items = [];
  let quote = null;
  let start = 0;
  for (let at = 0; at < inner.length; at += 1) {
    const char = inner[at];
    if (quote) {
      if (char === "\\" && quote === '"') at += 1;
      else if (char === quote) quote = null;
    } else if (char === '"' || char === "'") quote = char;
    else if (char === ",") {
      items.push(inner.slice(start, at));
      start = at + 1;
    }
  }
  items.push(inner.slice(start));
  return items.map((item) => item.trim()).filter((item) => item !== "");
}

function flowMapping(text, line) {
  if (!text.endsWith("}")) throw fail(line, "a multi-line flow mapping is not supported");
  const result = {};
  for (const item of flowItems(text.slice(1, -1))) {
    const match = KEY.exec(item);
    if (!match) throw fail(line, "a flow mapping holds key: value pairs");
    const value = (match[2] ?? "").trim();
    if (value.startsWith("{")) throw fail(line, "nesting deeper than one mapping is not supported");
    store(result, keyOf(match[1]), scalar(value, line), line);
  }
  return result;
}

function store(mapping, key, value, line) {
  if (Object.hasOwn(mapping, key)) throw fail(line, `duplicate key ${key}`);
  mapping[key] = value;
}

function valueOf(text, line) {
  return text.startsWith("{") ? flowMapping(text, line) : scalar(text, line);
}

// [{ number, indent, text }] of the lines that hold something.
function significant(source) {
  return source.split("\n").flatMap((raw, index) => {
    const number = index + 1;
    const indent = /^[ \t]*/.exec(raw)[0];
    if (indent.includes("\t")) throw fail(number, "tab indentation is not supported");
    const text = withoutComment(raw.slice(indent.length));
    return text === "" ? [] : [{ number, indent: indent.length, text }];
  });
}

/** @type {(text: string) => null | object | unknown[] | string | number | boolean} throws Invalid with a line number */
export function safeLoad(text) {
  const rows = significant(text);
  if (rows.length === 0) return null;
  if (rows[0].text.startsWith("- ") || rows[0].text === "-") throw fail(rows[0].number, "a sequence is not supported");
  if (rows.length === 1 && !KEY.test(rows[0].text)) return scalar(rows[0].text, rows[0].number);

  const result = {};
  let parent = null;
  for (const { number, indent, text: content } of rows) {
    if (content.startsWith("- ") || content === "-") throw fail(number, "a sequence inside a mapping is not supported");
    const match = KEY.exec(content);
    if (!match) throw fail(number, "expected a key: value pair");
    const key = keyOf(match[1]);
    const value = (match[2] ?? "").trim();
    if (indent === 0) {
      store(result, key, value === "" ? null : valueOf(value, number), number);
      parent = value === "" ? key : null;
    } else if (indent === 2 && parent !== null) {
      if (result[parent] === null) result[parent] = {};
      store(result[parent], key, value === "" ? null : valueOf(value, number), number);
    } else if (indent === 2) {
      throw fail(number, "unexpected indentation");
    } else {
      throw fail(number, "nesting deeper than one mapping is not supported");
    }
  }
  return result;
}
