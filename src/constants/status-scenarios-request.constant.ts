import type { IStatusScenario } from "../interfaces";

/**
 * Situations where the request itself is wrong: malformed, invalid, wrong method, format or size, or failed preconditions.
 * Part of `STATUS_SCENARIOS`; see that constant for how they are matched.
 * @constant
 */
export const REQUEST_STATUS_SCENARIOS: IStatusScenario[] = [
  {
    code: 400,
    insteadOf: [
      {
        code: 422,
        reason:
          "Use 422 if the request is well-formed but its values fail validation. Many APIs use 400 for both; follow your API's convention.",
      },
    ],
    keywords: [
      "malformed",
      "invalid json",
      "bad json",
      "not valid json",
      "json",
      "parse",
      "parsing",
      "syntax",
      "bad request",
      "missing required",
      "missing field",
      "missing parameter",
      "missing param",
      "required field",
      "required parameter",
      "cannot be parsed",
      "can t be parsed",
      "query param",
      "query parameter",
    ],
    reason:
      "The request is malformed: it cannot be parsed, or required parts are missing.",
  },
  {
    code: 422,
    insteadOf: [
      {
        code: 400,
        reason:
          "Use 400 if the request cannot be parsed at all. If your API uses 400 for all invalid input, stay consistent.",
      },
      {
        code: 409,
        reason:
          "Use 409 if the values are valid but clash with existing data, such as a duplicate email.",
      },
    ],
    keywords: [
      "validation",
      "validate",
      "invalid value",
      "invalid email",
      "invalid format",
      "invalid input",
      "invalid field",
      "invalid date",
      "not a valid",
      "fails validation",
      "failed validation",
      "business rule",
      "semantic",
      "out of range",
      "too short",
      "constraint",
      "schema",
    ],
    reason:
      "The request is well-formed, but its values fail validation or business rules.",
  },
  {
    code: 405,
    insteadOf: [
      {
        code: 404,
        reason: "Use 404 if the path does not exist at all.",
      },
      {
        code: 501,
        reason:
          "Use 501 if the server does not support this method on any resource.",
      },
    ],
    keywords: [
      "method not allowed",
      "wrong method",
      "http method",
      "method",
      "get only",
      "post only",
      "read only endpoint",
    ],
    reason:
      "The endpoint exists but does not support this HTTP method. Send an Allow header with the methods it does support.",
  },
  {
    code: 412,
    insteadOf: [
      {
        code: 409,
        reason: "Use 409 for conflicts when no conditional header was sent.",
      },
      {
        code: 428,
        reason:
          "Use 428 if the client must send a conditional header but did not.",
      },
    ],
    keywords: [
      "precondition",
      "if match",
      "if unmodified since",
      "etag",
      "stale",
      "optimistic",
      "lost update",
    ],
    reason:
      "A conditional header (If-Match, If-Unmodified-Since) no longer matches the resource.",
  },
  {
    code: 428,
    insteadOf: [
      {
        code: 412,
        reason:
          "Use 412 if the client sent a conditional header and it did not match.",
      },
    ],
    keywords: [
      "precondition required",
      "require if match",
      "requires if match",
      "conditional request required",
      "missing if match",
      "missing etag",
    ],
    reason:
      "The server requires a conditional request (e.g. If-Match) to prevent lost updates, and none was sent.",
  },
  {
    code: 413,
    insteadOf: [
      {
        code: 414,
        reason: "Use 414 if the URL, not the body, is too long.",
      },
    ],
    keywords: [
      "payload too large",
      "too large",
      "too big",
      "file size",
      "upload size",
      "body too large",
      "request too large",
      "entity too large",
      "exceeds size",
      "size limit",
      "max size",
    ],
    reason: "The request body is larger than the server accepts.",
  },
  {
    code: 414,
    insteadOf: [
      {
        code: 413,
        reason: "Use 413 if the body, not the URL, is too large.",
      },
    ],
    keywords: [
      "url too long",
      "uri too long",
      "query string too long",
      "long url",
    ],
    reason: "The request URL is longer than the server accepts.",
  },
  {
    code: 415,
    insteadOf: [
      {
        code: 406,
        reason:
          "Use 406 if the problem is the response format the client asked for in Accept.",
      },
    ],
    keywords: [
      "content type",
      "media type",
      "unsupported format",
      "not json",
      "xml",
      "form data",
      "multipart",
      "wrong format",
    ],
    reason:
      "The request body uses a format (Content-Type) the endpoint does not accept.",
  },
  {
    code: 406,
    insteadOf: [
      {
        code: 415,
        reason: "Use 415 if the problem is the format of the request body.",
      },
    ],
    keywords: [
      "accept header",
      "not acceptable",
      "response format",
      "cannot produce",
    ],
    reason:
      "The server cannot produce a response in any format listed in the client's Accept header.",
  },
  {
    code: 408,
    insteadOf: [
      {
        code: 504,
        reason: "Use 504 if a service your server calls timed out.",
      },
    ],
    keywords: [
      "client too slow",
      "request timeout",
      "idle connection",
      "slow upload",
    ],
    reason: "The client took too long to send its request.",
  },
];
