/**
 * Status class filter accepted by `list_http_statuses`.
 */
export type StatusClassFilter = "1xx" | "2xx" | "3xx" | "4xx" | "5xx";

/**
 * Options for listing HTTP status codes.
 * @interface
 */
export interface IListHttpStatusesOptions {
  /** Only list codes of this class, e.g. "4xx". Lists every class when omitted. */
  statusClass?: StatusClassFilter;
  /** Only list codes that have a named http-error-kit class. */
  withErrorClassOnly?: boolean;
}

/**
 * Compact summary of one HTTP status code.
 * @interface
 */
export interface IHttpStatusSummary {
  className?: string;
  code: number;
  description: string;
  name: string;
}

/**
 * Result returned by `list_http_statuses`.
 * @interface
 */
export interface IHttpStatusList {
  count: number;
  statuses: IHttpStatusSummary[];
}
