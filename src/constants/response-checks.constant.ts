import type { AuditSeverity } from "../interfaces";

/**
 * Headers an error status needs, with how strongly the RFCs require them.
 * 401, 405 and 407 MUST send theirs (RFC 9110); Retry-After on 429 and 503 is advised.
 * @constant
 */
export const REQUIRED_RESPONSE_HEADERS: Record<
  number,
  { header: string; severity: AuditSeverity }
> = {
  401: { header: "WWW-Authenticate", severity: "high" },
  405: { header: "Allow", severity: "high" },
  407: { header: "Proxy-Authenticate", severity: "high" },
  429: { header: "Retry-After", severity: "medium" },
  503: { header: "Retry-After", severity: "medium" },
};

/**
 * Statuses a client may retry automatically, with backoff.
 * @constant
 */
export const RETRYABLE_STATUSES = [408, 425, 429, 502, 503, 504];

/**
 * Members defined for RFC 9457 Problem Details objects.
 * @constant
 */
export const PROBLEM_DETAILS_MEMBERS = [
  "type",
  "title",
  "status",
  "detail",
  "instance",
];

/**
 * Body fields that commonly repeat the HTTP status.
 * @constant
 */
export const BODY_STATUS_FIELDS = ["status", "statusCode", "code"];

/**
 * Signs of a stack trace in a response body (Node.js, Python, Java, .NET, PHP). Line breaks
 * may be real or JSON-escaped ("\n", "\t" inside a string field), since stacks usually leak in JSON.
 * @constant
 */
export const STACK_TRACE_PATTERN =
  /(?:\n|\\n)(?:\s|\\t)*at\s+\S[^\n]*?[(\s][^\s()]+:\d+:\d+|Traceback \(most recent call last\)|(?:\n|\\n)(?:\s|\\t)*at\s+[\w$.]+\([\w$]+\.java:\d+\)|(?:\n|\\n)(?:\s|\\t)*at\s+[\w.]+\([^)]*\)\s+in\s+[^\n]+:line\s+\d+|#\d+\s+\S+\.php\(\d+\)/;

/**
 * Signs of internal details in a response body: database errors, network errors and
 * file system paths.
 * @constant
 */
export const INTERNAL_DETAIL_PATTERN =
  /SQLSTATE|ER_[A-Z_]{4,}|ECONNREFUSED|ECONNRESET|ETIMEDOUT|ENOTFOUND|syntax error at or near|duplicate key value violates|violates foreign key constraint|MongoServerError|PrismaClient\w*Error|SequelizeDatabaseError|(?:\/home|\/usr|\/var|\/app|[A-Z]:\\)[\\/][\w.\\/-]+\.(?:js|ts|py|java|php|rb|cs)\b/;
