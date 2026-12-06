import type { StatusClassFilter } from "../interfaces";

/**
 * Status classes accepted by `list_http_statuses`.
 * @constant
 */
export const STATUS_CLASS_FILTERS: readonly [StatusClassFilter, ...StatusClassFilter[]] = [
  "1xx",
  "2xx",
  "3xx",
  "4xx",
  "5xx",
];
