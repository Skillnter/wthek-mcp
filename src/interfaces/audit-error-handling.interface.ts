/**
 * Severity level of an error handling audit finding.
 */
export type AuditSeverity = "high" | "low" | "medium";

/**
 * An exact code replacement suggested by an audit finding.
 * @interface
 */
export interface IAuditReplacement {
  /** Text found in the snippet. */
  from: string;
  /** 1-based line of the snippet where it was found. */
  line: number;
  /** Extra change needed beyond the text swap, if any. */
  note?: string;
  /** Text to put in its place. */
  to: string;
}

/**
 * A single finding detected during an error handling audit.
 * @interface
 */
export interface IAuditIssue {
  description: string;
  /** 1-based line numbers in the snippet where the pattern was found; empty when it cannot be pinned to a line. */
  lines: number[];
  /** Exact replacements, when the rule can suggest them. */
  replacements?: IAuditReplacement[];
  rule: string;
  severity: AuditSeverity;
  suggestion: string;
}

/**
 * Result returned by the error handling audit tool.
 * @interface
 */
export interface IAuditResult {
  codeSnippetLength: number;
  hasIssues: boolean;
  issues: IAuditIssue[];
  issuesCount: number;
  summary: string;
}

/**
 * Source code prepared for the audit rules by `scanCode`. Every lookup is
 * linear or logarithmic, so a large snippet can't block the server.
 * @interface
 */
export interface IScannedCode {
  /** The original code. */
  code: string;
  /** Opening brace of the innermost function body around an index, or -1. */
  enclosingFunction: (index: number) => number;
  /** 1-based line of an index. */
  lineAt: (index: number) => number;
  /**
   * The code with comments and the contents of string, template and regular
   * expression literals replaced by spaces. Quotes, offsets and line breaks
   * are kept, so a match in `masked` is at the same place in `code`.
   */
  masked: string;
  /** Index of the bracket matching the one at each index, or -1. */
  pairs: Int32Array;
}

/**
 * Audit rule definition for detecting error handling anti-patterns.
 * @interface
 */
export interface IAuditRuleDefinition {
  description: string;
  /** 1-based lines where the rule matches, in order; empty when it doesn't. */
  findLines: (source: IScannedCode) => number[];
  /** Exact replacements, for rules that can suggest them. */
  findReplacements?: (source: IScannedCode) => IAuditReplacement[];
  rule: string;
  severity: AuditSeverity;
  suggestion: string;
}

/**
 * A pattern that finds errors created with another HTTP error library.
 * @interface
 */
export interface IErrorLibraryPattern {
  /** What group 1 holds; for "codeOrStatusName", group 2 holds a status name. */
  capture: "code" | "codeOrStatusName" | "name";
  library: string;
  /** Extra change needed beyond the text swap. */
  note?: string;
  /** Global pattern; group 1 is the captured value. */
  pattern: RegExp;
}
