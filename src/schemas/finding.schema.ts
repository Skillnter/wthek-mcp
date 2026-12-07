import { z } from "zod";

/**
 * Severity of a finding reported by `audit_error_handling` or `check_error_response`.
 */
export const SEVERITY_SCHEMA = z.enum(["high", "medium", "low"]);

/**
 * Output fields shared by audit issues and error response findings.
 */
export const FINDING_FIELDS = {
  rule: z.string(),
  severity: SEVERITY_SCHEMA,
  suggestion: z.string(),
};
