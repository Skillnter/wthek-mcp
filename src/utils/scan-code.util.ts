import type { IScannedCode } from "../interfaces";

const SPACE = 32;
const LF = 10;
const CR = 13;

/** Characters after which a `/` starts a regular expression, not a division. */
const REGEX_PRECEDERS = new Set("(,=:[!&|?{};+-*%<>~^}");
const REGEX_KEYWORDS = new Set([
  "await",
  "case",
  "delete",
  "do",
  "else",
  "in",
  "instanceof",
  "new",
  "of",
  "return",
  "throw",
  "typeof",
  "void",
  "yield",
]);
/** Words before `(...) {` that make the block a statement, not a function. */
const CONTROL_KEYWORDS = new Set([
  "catch",
  "for",
  "if",
  "switch",
  "while",
  "with",
]);

const isIdentifierChar = (char: string): boolean => /[\w$]/.test(char);
const isSpace = (char: string): boolean => /\s/.test(char);

/** The word that ends at `end` (inclusive). */
const wordBefore = (text: string, end: number): string => {
  let start = end;
  while (start >= 0 && isIdentifierChar(text[start])) {
    start--;
  }
  return text.slice(start + 1, end + 1);
};

/**
 * Masks comments and literal contents in one pass over the code.
 */
class CodeMasker {
  private readonly out: Uint16Array;
  private readonly length: number;
  /** Brace depth at each open `${`, to know which `}` resumes the template. */
  private readonly templates: number[] = [];
  private depth = 0;
  /** Index of the last code character, to tell a regex from a division. */
  private lastCode = -1;
  /** Slashes before this index can't start a regex (see `regex`). */
  private noRegexBefore = 0;

  constructor(private readonly code: string) {
    this.length = code.length;
    this.out = new Uint16Array(code.length);
    for (let i = 0; i < code.length; i++) {
      this.out[i] = code.charCodeAt(i);
    }
  }

  run(): string {
    let i = 0;
    while (i < this.length) {
      i = this.step(i);
    }
    let masked = "";
    const chunk = 8192;
    for (let k = 0; k < this.length; k += chunk) {
      masked += String.fromCharCode.apply(
        null,
        this.out.subarray(k, k + chunk) as unknown as number[],
      );
    }
    return masked;
  }

  /** Handles the character at `i`; returns the next index to read. */
  private step(i: number): number {
    const char = this.code[i];
    if (char === "/") return this.slash(i);
    if (char === '"' || char === "'") return this.quoted(i, char);
    if (char === "`") return this.template(i + 1);
    if (char === "}" && this.closesTemplate()) {
      this.templates.pop();
      return this.template(i + 1);
    }
    return this.plain(i, char);
  }

  private blank(from: number, to: number): void {
    for (let k = from; k < to; k++) {
      if (this.out[k] !== LF && this.out[k] !== CR) {
        this.out[k] = SPACE;
      }
    }
  }

  private plain(i: number, char: string): number {
    if (char === "{") this.depth++;
    if (char === "}") this.depth--;
    if (!isSpace(char)) this.lastCode = i;
    return i + 1;
  }

  private closesTemplate(): boolean {
    return this.templates[this.templates.length - 1] === this.depth;
  }

  private slash(i: number): number {
    const next = this.code[i + 1];
    if (next === "/") return this.comment(i, "\n", 0);
    if (next === "*") return this.comment(i, "*/", 2);
    if (i >= this.noRegexBefore && this.regexAllowed()) return this.regex(i);
    return this.plain(i, "/");
  }

  private comment(i: number, terminator: string, keep: number): number {
    const end = this.code.indexOf(terminator, i + 2);
    const stop = end === -1 ? this.length : end + keep;
    this.blank(i, stop);
    return stop;
  }

  private quoted(i: number, quote: string): number {
    let j = i + 1;
    while (j < this.length && this.code[j] !== quote && this.code[j] !== "\n") {
      j += this.code[j] === "\\" ? 2 : 1;
    }
    const stop = Math.min(j, this.length);
    this.blank(i + 1, stop);
    this.lastCode = stop;
    return stop + 1;
  }

  /** Masks template text from `start`; returns where code resumes. */
  private template(start: number): number {
    let j = start;
    while (j < this.length) {
      const char = this.code[j];
      if (char === "\\") {
        j += 2;
      } else if (char === "`" || (char === "$" && this.code[j + 1] === "{")) {
        this.blank(start, j);
        if (char === "`") {
          this.lastCode = j;
          return j + 1;
        }
        this.templates.push(this.depth);
        this.lastCode = j + 1;
        return j + 2;
      } else {
        j++;
      }
    }
    this.blank(start, this.length);
    return this.length;
  }

  private regexAllowed(): boolean {
    if (this.lastCode === -1) return true;
    const char = this.code[this.lastCode];
    if (REGEX_PRECEDERS.has(char)) return true;
    return (
      isIdentifierChar(char) &&
      REGEX_KEYWORDS.has(wordBefore(this.code, this.lastCode))
    );
  }

  private regex(i: number): number {
    const end = regexEnd(this.code, i + 1);
    if (end === -1) {
      // No closing slash on this line: don't rescan it from later slashes,
      // which keeps a long line of divisions linear.
      const lineEnd = this.code.indexOf("\n", i);
      this.noRegexBefore = lineEnd === -1 ? this.length : lineEnd;
      return this.plain(i, "/");
    }
    this.blank(i + 1, end);
    this.lastCode = end;
    return end + 1;
  }
}

/** End of a regular expression body starting at `start`, or -1. */
const regexEnd = (code: string, start: number): number => {
  let inClass = false;
  for (let j = start; j < code.length; j++) {
    const char = code[j];
    if (char === "\n") return -1;
    if (char === "\\") {
      j++;
    } else if (char === "[" || char === "]") {
      inClass = char === "[";
    } else if (char === "/" && !inClass) {
      return j;
    }
  }
  return -1;
};

const maskCode = (code: string): string => new CodeMasker(code).run();

const OPENERS: Record<string, string> = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set([")", "]", "}"]);

/** Pairs every bracket with its match in one pass. */
const pairBrackets = (masked: string): Int32Array => {
  const pairs = new Int32Array(masked.length).fill(-1);
  const stack: number[] = [];
  for (let i = 0; i < masked.length; i++) {
    const char = masked[i];
    if (OPENERS[char]) {
      stack.push(i);
    } else if (CLOSERS.has(char)) {
      // Drop unclosed openers until one matches, so one stray bracket
      // doesn't unpair the rest of the file.
      let top = stack.length - 1;
      while (top >= 0 && OPENERS[masked[stack[top]]] !== char) top--;
      if (top >= 0) {
        const open = stack[top];
        stack.length = top;
        pairs[open] = i;
        pairs[i] = open;
      }
    }
  }
  return pairs;
};

/** Whether the `{` at `open` starts a function body. */
const isFunctionBody = (
  masked: string,
  pairs: Int32Array,
  open: number,
): boolean => {
  let k = open - 1;
  while (k >= 0 && isSpace(masked[k])) k--;
  if (masked[k] === ">" && masked[k - 1] === "=") return true;
  if (masked[k] !== ")" || pairs[k] === -1) return false;
  let before = pairs[k] - 1;
  while (before >= 0 && isSpace(masked[before])) before--;
  return !CONTROL_KEYWORDS.has(wordBefore(masked, before));
};

/** For every `{`, the innermost function body that contains it (or itself). */
const mapFunctions = (masked: string, pairs: Int32Array): Int32Array => {
  const owner = new Int32Array(masked.length).fill(-1);
  const stack: number[] = [];
  let current = -1;
  for (let i = 0; i < masked.length; i++) {
    const char = masked[i];
    if (char === "{" && pairs[i] !== -1) {
      stack.push(current);
      if (isFunctionBody(masked, pairs, i)) current = i;
    } else if (char === "}" && pairs[i] !== -1 && stack.length) {
      owner[i] = current;
      current = stack.pop() as number;
      continue;
    }
    owner[i] = current;
  }
  return owner;
};

/**
 * Prepares code for the audit rules: masks comments and literals, pairs
 * brackets, and maps indexes to lines and to their enclosing function.
 *
 * @param {string} code - Source code.
 * @returns {IScannedCode} The prepared code.
 *
 * @example
 * ```typescript
 * const scanned = scanCode('const a = "x"; // note');
 * scanned.masked; // 'const a = " ";        '
 * ```
 */
export const scanCode = (code: string): IScannedCode => {
  const masked = maskCode(code);
  const pairs = pairBrackets(masked);
  const owner = mapFunctions(masked, pairs);
  const lineStarts = [0];
  for (let i = 0; i < code.length; i++) {
    if (code[i] === "\n") lineStarts.push(i + 1);
  }
  const lineAt = (index: number): number => {
    let low = 0;
    let high = lineStarts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (lineStarts[middle] <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
  return {
    code,
    enclosingFunction: (index) => owner[index] ?? -1,
    lineAt,
    masked,
    pairs,
  };
};

/**
 * Sorted start indexes of a pattern's matches. The pattern must be global and
 * must not match the empty string.
 */
export const findAll = (text: string, pattern: RegExp): number[] => {
  const found: number[] = [];
  pattern.lastIndex = 0;
  let match = pattern.exec(text);
  while (match) {
    found.push(match.index);
    match = pattern.exec(text);
  }
  return found;
};

/**
 * First of the sorted `positions` within `[from, to)`, or -1.
 */
export const firstIn = (
  positions: number[],
  from: number,
  to: number,
): number => {
  let low = 0;
  let high = positions.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (positions[middle] < from) low = middle + 1;
    else high = middle;
  }
  return low < positions.length && positions[low] < to ? positions[low] : -1;
};
