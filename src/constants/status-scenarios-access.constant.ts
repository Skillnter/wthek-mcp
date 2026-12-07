import type { IStatusScenario } from "../interfaces";

/**
 * Situations about who may do what and the state of the resource: authentication, permissions, missing or conflicting resources, limits, payment, locks and legal blocks.
 * Part of `STATUS_SCENARIOS`; see that constant for how they are matched.
 * @constant
 */
export const ACCESS_STATUS_SCENARIOS: IStatusScenario[] = [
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
];
