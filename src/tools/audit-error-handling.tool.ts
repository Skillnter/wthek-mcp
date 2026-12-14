import { AUDIT_RULES } from "../constants";
import type {
  IAuditIssue,
  IAuditResult,
  IAuditRuleDefinition,
  IScannedCode,
} from "../interfaces";
import { scanCode } from "../utils/scan-code.util";

/**
 * Builds the issue for a rule, or `null` when it does not match. Rules with
 * exact replacements report the lines of their replacements.
 */
const buildIssue = (
  ruleDef: IAuditRuleDefinition,
  source: IScannedCode,
): IAuditIssue | null => {
  const lines = ruleDef.findLines(source);
  if (lines.length === 0) {
    return null;
  }
  const issue: IAuditIssue = {
    description: ruleDef.description,
    lines,
    rule: ruleDef.rule,
    severity: ruleDef.severity,
    suggestion: ruleDef.suggestion,
  };
  if (ruleDef.findReplacements) {
    issue.replacements = ruleDef.findReplacements(source);
  }
  return issue;
};

/**
 * Audits a source code snippet for common HTTP error handling anti-patterns.
 * Uses pattern heuristics to detect error responses written by hand, generic
 * and literal throws, missing headersSent checks, swallowed errors, empty
 * catch blocks, stack traces sent to clients and MCP error handling, and
 * suggests @wthek improvements. Comments and strings are ignored, and each
 * check looks at the block or function a finding is in. Each finding lists
 * the snippet lines where it was found. Runs in linear time.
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
  const source = scanCode(code);
  const issues: IAuditIssue[] = [];

  for (const ruleDef of AUDIT_RULES) {
    const issue = buildIssue(ruleDef, source);
    if (issue) {
      issues.push(issue);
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
