import {
  getStatusDescription,
  getStatusName,
  isValidStatusCode,
} from "http-response-status-code";

import {
  BODY_STATUS_FIELDS,
  INTERNAL_DETAIL_PATTERN,
  PROBLEM_DETAILS_MEMBERS,
  REQUIRED_RESPONSE_HEADERS,
  RETRYABLE_STATUSES,
  STACK_TRACE_PATTERN,
  STATUS_CLASS_MAP,
} from "../constants";
import type {
  AuditSeverity,
  IResponseCheckInput,
  IResponseCheckResult,
  IResponseFinding,
} from "../interfaces";

type Headers = Record<string, string>;
type UnknownRecord = Record<string, unknown>;

const RETRY_AFTER_SECONDS = /^\d+$/;
const JSON_CONTENT_TYPE = /\bjson\b/i;
const PROBLEM_CONTENT_TYPE = /application\/problem\+json/i;

const finding = (
  rule: string,
  severity: AuditSeverity,
  message: string,
  suggestion: string,
): IResponseFinding => ({ message, rule, severity, suggestion });

const lowerCaseHeaders = (headers: Headers): Headers =>
  Object.keys(headers).reduce<Headers>((all, name) => {
    all[name.trim().toLowerCase()] = String(headers[name]).trim();
    return all;
  }, {});

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseJson = (body: string): { ok: boolean; value?: unknown } => {
  try {
    return { ok: true, value: JSON.parse(body) };
  } catch {
    return { ok: false };
  }
};

const checkStatus = (status: number): IResponseFinding[] => {
  if (!isValidStatusCode(status)) {
    return [
      finding(
        "unregistered-status",
        status >= 100 && status <= 599 ? "low" : "high",
        `${status} is not a registered HTTP status code.`,
        "Use a registered status; call recommend_http_status to pick one for the situation.",
      ),
    ];
  }
  if (status < 400) {
    return [
      finding(
        "not-an-error-status",
        "low",
        `${status} is not an error status, so clients will treat the response as successful.`,
        "If the request failed, return a 4xx or 5xx status instead of an error body with a success status.",
      ),
    ];
  }
  return [];
};

const checkRequiredHeaders = (
  status: number,
  headers: Headers,
): IResponseFinding[] => {
  const required = REQUIRED_RESPONSE_HEADERS[status];
  if (!required || headers[required.header.toLowerCase()]) {
    return [];
  }
  return [
    finding(
      "missing-required-header",
      required.severity,
      `${status} responses should include the ${required.header} header.`,
      `Set ${required.header}; with http-error-kit use error.setHeaders({ "${required.header}": "..." }), which @wthek middleware sends.`,
    ),
  ];
};

const checkRetryAfter = (headers: Headers): IResponseFinding[] => {
  const value = headers["retry-after"];
  if (
    value === undefined ||
    RETRY_AFTER_SECONDS.test(value) ||
    !isNaN(Date.parse(value))
  ) {
    return [];
  }
  return [
    finding(
      "invalid-retry-after",
      "medium",
      `Retry-After "${value}" is neither a number of seconds nor an HTTP date.`,
      'Send whole seconds (e.g. "120") or an HTTP date (e.g. "Wed, 21 Oct 2026 07:28:00 GMT").',
    ),
  ];
};

const checkStatusMember = (
  status: number,
  body: UnknownRecord,
): IResponseFinding[] => {
  const field = BODY_STATUS_FIELDS.find(
    (name) =>
      typeof body[name] === "number" &&
      body[name] !== status &&
      isValidStatusCode(body[name] as number),
  );
  if (!field) {
    return [];
  }
  return [
    finding(
      "status-mismatch",
      "high",
      `The body says ${field} ${String(body[field])} but the response status is ${status}.`,
      "Send the same status in the response and the body; @wthek middleware sets both from the thrown error.",
    ),
  ];
};

const checkProblemMembers = (body: UnknownRecord): IResponseFinding[] => {
  const wrongType = PROBLEM_DETAILS_MEMBERS.filter((name) => {
    const expected = name === "status" ? "number" : "string";
    return body[name] !== undefined && typeof body[name] !== expected;
  });
  if (wrongType.length === 0) {
    return [];
  }
  return [
    finding(
      "invalid-problem-details",
      "medium",
      `Problem Details members with the wrong type: ${wrongType.join(", ")}.`,
      "Per RFC 9457, status is a number and type, title, detail and instance are strings.",
    ),
  ];
};

const looksLikeProblemDetails = (body: UnknownRecord): boolean =>
  (typeof body.title === "string" || typeof body.type === "string") &&
  PROBLEM_DETAILS_MEMBERS.filter((name) => body[name] !== undefined).length >=
    2;

const checkProblemContentType = (
  contentType: string,
  isProblemType: boolean,
): IResponseFinding[] =>
  isProblemType
    ? []
    : [
        finding(
          "problem-details-content-type",
          "low",
          `The body is Problem Details but the Content-Type is "${contentType || "missing"}".`,
          "Send Content-Type: application/problem+json so clients recognise the format (RFC 9457).",
        ),
      ];

const checkJsonBody = (
  status: number,
  contentType: string,
  json: unknown,
): { findings: IResponseFinding[]; isProblemDetails: boolean } => {
  if (!isRecord(json)) {
    return { findings: [], isProblemDetails: false };
  }
  const isProblemType = PROBLEM_CONTENT_TYPE.test(contentType);
  const isProblemDetails = isProblemType || looksLikeProblemDetails(json);
  const findings = checkStatusMember(status, json);
  if (isProblemDetails) {
    findings.push(
      ...checkProblemMembers(json),
      ...checkProblemContentType(contentType, isProblemType),
    );
  }
  return { findings, isProblemDetails };
};

const checkContentType = (
  contentType: string,
  isJson: boolean,
): IResponseFinding[] => {
  if (!contentType) {
    return [
      finding(
        "missing-content-type",
        "medium",
        "The response has a body but no Content-Type header.",
        "Set Content-Type (e.g. application/json or application/problem+json) so clients can parse the body.",
      ),
    ];
  }
  if (JSON_CONTENT_TYPE.test(contentType) && !isJson) {
    return [
      finding(
        "invalid-json-body",
        "high",
        `Content-Type is "${contentType}" but the body is not valid JSON.`,
        "Make sure the error body is serialized JSON, not an HTML error page or plain text.",
      ),
    ];
  }
  if (!JSON_CONTENT_TYPE.test(contentType) && isJson) {
    return [
      finding(
        "content-type-mismatch",
        "medium",
        `The body is JSON but Content-Type is "${contentType}".`,
        "Send Content-Type: application/json or application/problem+json.",
      ),
    ];
  }
  return [];
};

const checkLeaks = (status: number, body: string): IResponseFinding[] => {
  const findings: IResponseFinding[] = [];
  if (STACK_TRACE_PATTERN.test(body)) {
    findings.push(
      finding(
        "stack-trace-leak",
        "high",
        "The body contains a stack trace, which exposes code structure to clients.",
        "Log the stack on the server and return only a safe message; @wthek middleware and http-error-kit formatters keep stacks out of responses.",
      ),
    );
  }
  if (INTERNAL_DETAIL_PATTERN.test(body)) {
    findings.push(
      finding(
        "internal-detail-leak",
        status >= 500 ? "high" : "medium",
        "The body contains internal details such as database errors, network errors or server file paths.",
        "Return a generic message for internal failures and keep details in server logs.",
      ),
    );
  }
  return findings;
};

const checkBody = (
  status: number,
  headers: Headers,
  body: string,
): { findings: IResponseFinding[]; isProblemDetails: boolean } => {
  if (!body.trim()) {
    const findings =
      status >= 400
        ? [
            finding(
              "empty-error-body",
              "low",
              "The error response has no body, so clients get no explanation.",
              "Return a short JSON body with a message; throwing an http-error-kit error through @wthek middleware does this.",
            ),
          ]
        : [];
    return { findings, isProblemDetails: false };
  }
  const contentType = headers["content-type"] ?? "";
  const parsed = parseJson(body);
  const json = checkJsonBody(status, contentType, parsed.value);
  return {
    findings: [
      ...checkContentType(contentType, parsed.ok),
      ...json.findings,
      ...checkLeaks(status, body),
    ],
    isProblemDetails: json.isProblemDetails,
  };
};

const describeRetry = (status: number, headers: Headers): string => {
  if (status < 400) {
    return "Not an error; nothing to retry.";
  }
  if (status === 429 || status === 503) {
    return headers["retry-after"]
      ? `Retry after the Retry-After delay (${headers["retry-after"]}).`
      : "Retry later with exponential backoff; the response gives no Retry-After.";
  }
  if (RETRYABLE_STATUSES.indexOf(status) !== -1) {
    return "Retry with exponential backoff. Retry non-idempotent requests (e.g. POST) only if repeating them cannot apply the change twice.";
  }
  if (status === 401) {
    return "Do not retry unchanged; retry once with fresh credentials.";
  }
  return status >= 500
    ? "Do not retry automatically; the failure may not be temporary. An idempotent request may be retried once."
    : "Do not retry unchanged; fix the request first.";
};

const summarize = (findings: IResponseFinding[]): string => {
  if (findings.length === 0) {
    return "No problems found in this error response.";
  }
  const count = (severity: AuditSeverity): number =>
    findings.filter((item) => item.severity === severity).length;
  return `Found ${findings.length} problem(s): ${count("high")} high, ${count("medium")} medium, ${count("low")} low.`;
};

/**
 * Checks an HTTP error response for missing or invalid headers, body and content-type
 * mismatches, RFC 9457 Problem Details problems, a different status in the body, and
 * leaked stack traces or internal details. Also says whether a client should retry.
 *
 * @param {IResponseCheckInput} response - Status, headers and raw body text.
 * @returns {IResponseCheckResult} Findings with fixes, retry advice and a summary.
 *
 * @example
 * ```typescript
 * import { checkErrorResponse } from "@wthek/mcp";
 *
 * checkErrorResponse({ status: 429, headers: { "Content-Type": "application/json" }, body: '{"message":"Slow down"}' });
 * // findings: [{ rule: "missing-required-header", ... }], retryable: true
 * ```
 */
export const checkErrorResponse = ({
  body = "",
  headers = {},
  status,
}: IResponseCheckInput): IResponseCheckResult => {
  const normalized = lowerCaseHeaders(headers);
  const bodyCheck = checkBody(status, normalized, body);
  const findings = [
    ...checkStatus(status),
    ...checkRequiredHeaders(status, normalized),
    ...checkRetryAfter(normalized),
    ...bodyCheck.findings,
  ];

  const result: IResponseCheckResult = {
    findings,
    findingsCount: findings.length,
    isProblemDetails: bodyCheck.isProblemDetails,
    retryable: RETRYABLE_STATUSES.indexOf(status) !== -1,
    retryAdvice: describeRetry(status, normalized),
    status,
    summary: summarize(findings),
  };
  if (isValidStatusCode(status)) {
    result.name = getStatusName(status);
    if (STATUS_CLASS_MAP[status]) {
      result.className = STATUS_CLASS_MAP[status];
    }
    result.summary = `${status} ${getStatusDescription(status)}: ${result.summary}`;
  }
  return result;
};
