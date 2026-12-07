import type { IStatusScenario } from "../interfaces";

/**
 * Situations where the server or a service it depends on failed.
 * Part of `STATUS_SCENARIOS`; see that constant for how they are matched.
 * @constant
 */
export const SERVER_STATUS_SCENARIOS: IStatusScenario[] = [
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
      {
        code: 500,
        reason: "Use 500 for failures in your own code.",
      },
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
];
