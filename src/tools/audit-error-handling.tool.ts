import { AUDIT_RULES } from "../constants";
import type { IAuditIssue, IAuditResult } from "../interfaces";

/**
 * Returns the 1-based numbers of the lines that match a single-line pattern.
 */
const findLines = (code: string, pattern: RegExp): number[] =>
  code.split(/\r?\n/).reduce<number[]>((lines, line, index) => {
    if (pattern.test(line)) {
      lines.push(index + 1);
    }
    return lines;
  }, []);

/**
 * Audits a source code snippet for common HTTP error handling anti-patterns.
 * Uses pattern heuristics to detect unhandled exceptions, raw status mutations,
 * missing headersSent checks, swallowed errors and MCP error handling, and suggests @wthek
 * improvements. Each finding lists the snippet lines where it was found.
 *
 * @param {string} code - Source code string to audit.
 * @returns {IAuditResult} Diagnostic audit findings with actionable suggestions.
 *
 * @example
 * ```typescript
 * import { auditErrorHandling } from "@wthek/mcp";
 *
 * const report = auditErrorHandling(`
 *   app.get("/user", async (req, res) => {
 *     res.status(500).json({ error: "Something broke" });
 *   });
 * `);
 * console.log(report.issuesCount); // 2
 * ```
 */
export const auditErrorHandling = (code: string): IAuditResult => {
  const issues: IAuditIssue[] = [];

  for (const ruleDef of AUDIT_RULES) {
    if (ruleDef.isMatch(code)) {
      issues.push({
        description: ruleDef.description,
        lines: ruleDef.linePattern ? findLines(code, ruleDef.linePattern) : [],
        rule: ruleDef.rule,
        severity: ruleDef.severity,
        suggestion: ruleDef.suggestion,
      });
    }
  }

  const issuesCount = issues.length;
  const hasIssues = issuesCount > 0;
  const summary = hasIssues
    ? `Found ${issuesCount} error-handling anti-pattern(s). Review suggestions to adopt @wthek best practices.`
    : "No common error handling anti-patterns detected in the provided code snippet.";

  return {
    codeSnippetLength: code.length,
    hasIssues,
    issues,
    issuesCount,
    summary,
  };
};
