/**
 * Recovery hints returned in `_meta.error.recoveryHint` when a tool argument is invalid,
 * telling the agent what to do next.
 * @constant
 */
export const RECOVERY_HINTS = {
  PACKAGE_JSON:
    "Pass the full text of the project's package.json file, unchanged, as one JSON object.",
  STATUS_QUERY:
    'Pass a 3-digit status code (e.g. "404"), a status name (e.g. "NOT_FOUND") or an http-error-kit class name (e.g. "NotFoundError").',
  UNSUPPORTED_INTEGRATION:
    "Call list_supported_integrations for valid names, then retry with one of them.",
} as const;
