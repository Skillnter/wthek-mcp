import type { AuditSeverity } from "./audit-error-handling.interface";

/**
 * An HTTP error response to check.
 * @interface
 */
export interface IResponseCheckInput {
  /** Raw response body text; empty when there is none. */
  body?: string;
  /** Response headers; names are matched case-insensitively. */
  headers?: Record<string, string>;
  /** HTTP status code of the response. */
  status: number;
}

/**
 * One problem found in an HTTP error response.
 * @interface
 */
export interface IResponseFinding {
  message: string;
  rule: string;
  severity: AuditSeverity;
  suggestion: string;
}

/**
 * Result returned by `check_error_response`.
 * @interface
 */
export interface IResponseCheckResult {
  className?: string;
  findings: IResponseFinding[];
  findingsCount: number;
  /** True when the body is RFC 9457 Problem Details (by content type or members). */
  isProblemDetails: boolean;
  name?: string;
  /** True when a client may retry the same request automatically. */
  retryable: boolean;
  retryAdvice: string;
  status: number;
  summary: string;
}
