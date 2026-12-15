/**
 * Longest input, in characters, each tool accepts. Longer input is rejected
 * before the tool runs, so one request can't tie up the server.
 * @constant
 *
 * @example
 * ```typescript
 * import { INPUT_LIMITS } from "@wthek/mcp";
 *
 * INPUT_LIMITS.code; // 300000
 * ```
 */
export const INPUT_LIMITS = {
  /** Response body for check_error_response. */
  body: 300_000,
  /** Source code for audit_error_handling. */
  code: 300_000,
  /** Framework or validator name for get_framework_recipe. */
  framework: 100,
  /** Header name for check_error_response. */
  headerName: 256,
  /** Header value for check_error_response. */
  headerValue: 8192,
  /** package.json text for detect_project_setup. */
  packageJson: 200_000,
  /** Status code, name or class for lookup_http_status. */
  query: 200,
  /** Situation description for recommend_http_status. */
  situation: 2000,
} as const;
