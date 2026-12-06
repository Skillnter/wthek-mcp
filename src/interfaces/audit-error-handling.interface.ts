/**
 * Severity level of an error handling audit finding.
 */
export type AuditSeverity = "high" | "low" | "medium";

/**
 * A single finding detected during an error handling audit.
 * @interface
 */
export interface IAuditIssue {
  description: string;
  /** 1-based line numbers in the snippet where the pattern was found; empty when it cannot be pinned to a line. */
  lines: number[];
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
 * Audit rule definition for detecting error handling anti-patterns.
 * @interface
 */
export interface IAuditRuleDefinition {
  description: string;
  isMatch: (code: string) => boolean;
  /** Single-line pattern used to report where the finding is. */
  linePattern?: RegExp;
  rule: string;
  severity: AuditSeverity;
  suggestion: string;
}
