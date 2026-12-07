import type { IStatusScenario } from "../interfaces";

/**
 * Situations each error status fits, matched by whole-word keywords, with the statuses
 * they are most often confused with. Ordered by how often the status is the right answer,
 * which breaks ties between equally good matches.
 * @constant
 *
 * @example
 * ```typescript
 * import { STATUS_SCENARIOS } from "@wthek/mcp";
 *
 * STATUS_SCENARIOS.find((s) => s.code === 409)?.reason;
 * ```
 */
export const STATUS_SCENARIOS: IStatusScenario[] = [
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
    code: 401,
    insteadOf: [
      {
        code: 403,
        reason:
          "Use 403 if the client is authenticated but not allowed. Sending valid credentials can fix a 401, never a 403.",
      },
    ],
    keywords: [
      "not logged in",
      "logged out",
      "unauthenticated",
      "not authenticated",
      "authentication",
      "login required",
      "sign in",
      "no token",
      "missing token",
      "invalid token",
      "expired token",
      "token expired",
      "jwt",
      "bad credentials",
      "invalid credentials",
      "wrong password",
      "session expired",
      "api key",
      "no credentials",
      "unauthorized",
      "not authorized",
    ],
    reason:
      "The client is not authenticated: credentials are missing, invalid or expired.",
  },
  {
    code: 403,
    insteadOf: [
      {
        code: 401,
        reason:
          "Use 401 if the client is not authenticated, so valid credentials could fix it.",
      },
      {
        code: 404,
        reason:
          "Use 404 instead if revealing that the resource exists would leak information.",
      },
    ],
    keywords: [
      "forbidden",
      "permission",
      "permissions",
      "not allowed",
      "no access",
      "access denied",
      "denied",
      "insufficient",
      "role",
      "roles",
      "scope",
      "scopes",
      "admin only",
      "not the owner",
      "not owner",
      "ownership",
      "restricted",
      "logged in but",
      "other users",
      "other user s",
      "another user",
      "someone else",
      "not the author",
      "not their own",
      "unauthorized",
      "not authorized",
    ],
    reason: "The client is authenticated, but is not allowed to do this.",
  },
  {
    code: 404,
    insteadOf: [
      {
        code: 410,
        reason: "Use 410 if it existed and was removed permanently on purpose.",
      },
    ],
    keywords: [
      "not found",
      "does not exist",
      "doesn t exist",
      "not exist",
      "no such",
      "unknown id",
      "no record",
      "missing resource",
      "nonexistent",
      "non existent",
      "unknown route",
      "no matching",
      "cannot find",
      "can t find",
      "could not find",
    ],
    reason:
      "The resource does not exist, or the client must not know that it exists.",
  },
  {
    code: 409,
    insteadOf: [
      {
        code: 422,
        reason:
          "Use 422 if the values themselves are invalid. A duplicate is valid input that clashes with existing data.",
      },
      {
        code: 412,
        reason:
          "Use 412 if the client sent If-Match or If-Unmodified-Since and it no longer matches.",
      },
    ],
    keywords: [
      "already exists",
      "already exist",
      "already",
      "duplicate",
      "conflict",
      "conflicts",
      "already registered",
      "already taken",
      "taken",
      "in use",
      "unique",
      "concurrent",
      "concurrently",
      "invalid state",
      "wrong state",
      "version mismatch",
    ],
    reason:
      "The request conflicts with the current state of the resource, such as a duplicate or a concurrent change.",
  },
  {
    code: 429,
    insteadOf: [
      {
        code: 503,
        reason:
          "Use 503 if the whole service is overloaded or down, not one client over its limit.",
      },
    ],
    keywords: [
      "rate limit",
      "rate limited",
      "rate limiting",
      "too many",
      "throttle",
      "throttled",
      "throttling",
      "quota",
      "limit exceeded",
      "requests per",
      "slow down",
      "spam",
    ],
    reason: "The client sent too many requests in a given time.",
  },
  {
    code: 500,
    insteadOf: [
      {
        code: 502,
        reason:
          "Use 502 or 504 if a service you call failed, rather than your own code.",
      },
      {
        code: 503,
        reason:
          "Use 503 if the failure is temporary, such as a database outage, so clients retry later.",
      },
    ],
    keywords: [
      "unexpected",
      "unhandled",
      "bug",
      "crash",
      "crashed",
      "exception",
      "internal",
      "something went wrong",
      "unknown error",
      "database error",
      "query failed",
    ],
    reason:
      "An unexpected failure in your own server. Do not expose internal details in the message.",
  },
  {
    code: 502,
    insteadOf: [
      { code: 500, reason: "Use 500 for failures in your own code." },
      {
        code: 504,
        reason: "Use 504 if the upstream service did not respond in time.",
      },
    ],
    keywords: [
      "upstream",
      "third party",
      "external api",
      "external service",
      "downstream",
      "provider",
      "bad gateway",
      "invalid response",
      "proxy",
      "dependency failed",
      "mcp server",
      "agent failed",
      "api returned",
      "api failed",
      "api error",
      "service returned",
      "service failed",
      "returned an error",
      "upstream error",
    ],
    reason:
      "A service your server depends on returned an error or an invalid response.",
  },
  {
    code: 503,
    insteadOf: [
      {
        code: 429,
        reason: "Use 429 if one client exceeded its own rate limit.",
      },
      {
        code: 500,
        reason: "Use 500 for unexpected failures that a retry will not fix.",
      },
    ],
    keywords: [
      "maintenance",
      "overloaded",
      "overload",
      "unavailable",
      "down",
      "temporarily",
      "circuit breaker",
      "capacity",
      "not ready",
      "starting up",
      "shutting down",
      "unreachable",
      "connection refused",
      "outage",
    ],
    reason:
      "Your service is temporarily unable to handle requests, for example during maintenance, overload or an outage.",
  },
  {
    code: 504,
    insteadOf: [
      {
        code: 408,
        reason: "Use 408 only if the client was too slow to send its request.",
      },
      {
        code: 500,
        reason:
          "Use 500 if your own code failed rather than timing out on a dependency.",
      },
    ],
    keywords: [
      "timeout",
      "timed out",
      "time out",
      "gateway timeout",
      "took too long",
      "no response",
      "not respond",
      "did not respond",
      "didn t respond",
      "hangs",
    ],
    reason: "A service your server depends on did not respond in time.",
  },
  {
    code: 410,
    insteadOf: [
      {
        code: 404,
        reason:
          "Use 404 if you do not know, or do not want to say, whether it existed.",
      },
    ],
    keywords: [
      "permanently",
      "deleted",
      "removed",
      "gone",
      "no longer",
      "retired",
      "sunset",
      "decommissioned",
      "expired link",
    ],
    reason:
      "The resource existed but was removed permanently and will not come back.",
  },
  {
    code: 405,
    insteadOf: [
      { code: 404, reason: "Use 404 if the path does not exist at all." },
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
      { code: 414, reason: "Use 414 if the URL, not the body, is too long." },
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
      { code: 413, reason: "Use 413 if the body, not the URL, is too large." },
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
    code: 402,
    insteadOf: [
      {
        code: 403,
        reason:
          "402 is not widely standardised; many APIs use 403 for features outside the client's plan.",
      },
    ],
    keywords: [
      "payment",
      "payment required",
      "subscription",
      "billing",
      "plan",
      "trial expired",
      "credits",
      "unpaid",
      "upgrade plan",
    ],
    reason:
      "The action needs payment, such as an expired subscription or an unpaid plan.",
  },
  {
    code: 423,
    insteadOf: [
      {
        code: 409,
        reason:
          "Use 409 for general state conflicts that are not an explicit lock.",
      },
    ],
    keywords: ["locked", "lock", "being edited", "checked out"],
    reason:
      "The resource is locked, for example while another process edits it.",
  },
  {
    code: 451,
    insteadOf: [
      {
        code: 403,
        reason:
          "Use 403 for permission rules of your own, not legal requirements.",
      },
    ],
    keywords: [
      "legal",
      "law",
      "court",
      "gdpr",
      "censored",
      "censorship",
      "sanctions",
      "sanctioned",
      "government",
      "dmca",
      "copyright",
    ],
    reason:
      "Access is blocked for legal reasons, such as a court order or regional law.",
  },
  {
    code: 501,
    insteadOf: [
      {
        code: 405,
        reason:
          "Use 405 if the method works on other resources but not this one.",
      },
    ],
    keywords: [
      "not implemented",
      "not yet implemented",
      "coming soon",
      "unsupported feature",
      "not supported yet",
      "todo",
    ],
    reason: "The server does not support this functionality yet.",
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
