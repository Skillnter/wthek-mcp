import {
  getStatusClass,
  getStatusCode,
  getStatusDescription,
  getStatusName,
  getStatusReferenceUrl,
  isClientError,
  isServerError,
} from "http-response-status-code";
import type { HttpStatusClass } from "http-response-status-code";

import {
  DEPRECATED_CLASS_NAMES,
  ERROR_LIBRARY_ALIASES,
  STATUS_CLASS_MAP,
  STATUS_HEADERS_MAP,
} from "../constants";
import type { IHttpStatusLookupResult } from "../interfaces";
import { ownValue } from "../utils";

/**
 * Reverse index of http-error-kit class names (lowercase) to status codes.
 */
const CLASS_NAME_TO_CODE: Record<string, number> = Object.keys(
  STATUS_CLASS_MAP,
).reduce<Record<string, number>>((index, code) => {
  index[STATUS_CLASS_MAP[Number(code)].toLowerCase()] = Number(code);
  return index;
}, {});
// 1.x names resolve to the same status (and so to the 2.x class name).
for (const [oldName, newName] of Object.entries(DEPRECATED_CLASS_NAMES)) {
  CLASS_NAME_TO_CODE[oldName.toLowerCase()] =
    CLASS_NAME_TO_CODE[newName.toLowerCase()];
}

const DIGITS_ONLY = /^\d+$/;

/**
 * Normalizes an input query into an HTTP status number.
 * Accepts a numeric code ("404"), a status name ("NOT_FOUND", "not found"),
 * an http-error-kit class name ("NotFoundError") or a name from http-errors,
 * Boom or NestJS ("PayloadTooLarge").
 *
 * @param {number | string} query - Status code, status name or error class name.
 * @returns {number | undefined} The numeric status code, or undefined if the query matches no known name or class.
 */
const resolveStatusCode = (query: number | string): number | undefined => {
  if (typeof query === "number") {
    return query;
  }

  const trimmed = query.trim();
  if (DIGITS_ONLY.test(trimmed)) {
    return Number(trimmed);
  }

  const byClassName = ownValue(CLASS_NAME_TO_CODE, trimmed.toLowerCase());
  if (byClassName !== undefined) {
    return byClassName;
  }

  const normalized = trimmed.toUpperCase().replace(/\s+/g, "_");
  // Then names other libraries use, e.g. "payload too large" (NestJS, http-errors).
  return (
    getStatusCode(normalized) ??
    ownValue(
      ERROR_LIBRARY_ALIASES,
      trimmed
        .toLowerCase()
        .replace(/[\s_-]+/g, "")
        .replace(/(?:error|exception)$/, ""),
    )
  );
};

const CATEGORY_LABELS: Record<HttpStatusClass, string> = {
  ClientError: "client error (4xx)",
  Informational: "informational (1xx)",
  Redirectional: "redirection (3xx)",
  ServerError: "server error (5xx)",
  Success: "success (2xx)",
};

/**
 * Explains why a status query could not be resolved, so an AI agent can recover.
 * Unregistered codes inside a valid range are classified by range (RFC 9110 §15).
 *
 * @param {number | string} query - The query that failed to resolve.
 * @returns {string} A human-readable explanation with guidance.
 *
 * @example
 * ```typescript
 * import { describeUnknownStatusQuery } from "@wthek/mcp";
 *
 * describeUnknownStatusQuery("299");
 * // "299 is not a registered HTTP status code. By its range it is a success (2xx) code ..."
 * ```
 */
export const describeUnknownStatusQuery = (query: number | string): string => {
  const trimmed = String(query).trim();

  if (!DIGITS_ONLY.test(trimmed)) {
    return `"${trimmed}" does not match an HTTP status code, status name (e.g. "NOT_FOUND", "not found") or http-error-kit class name (e.g. "NotFoundError"). Pass a 3-digit code or a standard status name.`;
  }

  const code = Number(trimmed);
  const category = getStatusClass(code);
  if (!category) {
    return `${code} is outside the valid HTTP status code range (100-599).`;
  }

  const base = `${code} is not a registered HTTP status code. By its range it is a ${CATEGORY_LABELS[category]} code, so clients treat it like ${Math.floor(code / 100)}00 (RFC 9110 section 15).`;
  return category === "ClientError" || category === "ServerError"
    ? `${base} To return it as a custom error, use: throw new KitHttpError(${code}, "<message>") from http-error-kit.`
    : base;
};

/**
 * Looks up detailed information about an HTTP status code or status name.
 * Provides descriptions, headers, error class name, and usage examples for AI coding agents.
 *
 * @param {number | string} query - The numeric status code (e.g. 404, "404"), status name (e.g. "NOT_FOUND", "not found") or http-error-kit class name (e.g. "NotFoundError").
 * @returns {IHttpStatusLookupResult} Detailed metadata and code recipes for the status code.
 * @throws {Error} If the query does not match a registered status code; see `describeUnknownStatusQuery`.
 *
 * @example
 * ```typescript
 * import { lookupHttpStatus } from "@wthek/mcp";
 *
 * const info = lookupHttpStatus(404);
 * console.log(info.className); // "NotFoundError"
 * console.log(info.description); // "Not Found"
 * ```
 */
export const lookupHttpStatus = (
  query: number | string,
): IHttpStatusLookupResult => {
  const code = resolveStatusCode(query);
  const name = code === undefined ? undefined : getStatusName(code);
  // http-response-status-code 2.x returns undefined instead of throwing for unknown
  // input; this function keeps throwing, so the tool can explain the query instead.
  if (code === undefined || name === undefined) {
    throw new Error(`Unknown HTTP status: ${String(query)}`);
  }
  const description = String(getStatusDescription(code));
  const className = STATUS_CLASS_MAP[code];
  const recommendedHeaders = STATUS_HEADERS_MAP[code] ?? [];

  const clientErr = isClientError(code);
  const serverErr = isServerError(code);

  const importTarget = className ?? "KitHttpError";
  const instantiation = className
    ? `throw new ${className}("${description}");`
    : `throw new KitHttpError(${code}, "${description}");`;

  const exampleSnippet = [
    `import { ${importTarget} } from "http-error-kit";`,
    "",
    instantiation,
  ].join("\n");

  return {
    className,
    code,
    description,
    exampleSnippet,
    isClientError: Boolean(clientErr),
    isServerError: Boolean(serverErr),
    name,
    recommendedHeaders,
    rfcStandardUrl: getStatusReferenceUrl(code),
  };
};
