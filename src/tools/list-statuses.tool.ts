import {
  getClientErrorCodes,
  getInformationalCodes,
  getRedirectionalCodes,
  getServerErrorCodes,
  getStatusDescription,
  getStatusName,
  getSuccessCodes,
} from "http-response-status-code";

import { STATUS_CLASS_MAP } from "../constants";
import type {
  IHttpStatusList,
  IHttpStatusSummary,
  IListHttpStatusesOptions,
  StatusClassFilter,
} from "../interfaces";

const CODES_BY_CLASS: Record<StatusClassFilter, () => number[]> = {
  "1xx": getInformationalCodes,
  "2xx": getSuccessCodes,
  "3xx": getRedirectionalCodes,
  "4xx": getClientErrorCodes,
  "5xx": getServerErrorCodes,
};

const toSummary = (code: number): IHttpStatusSummary => {
  const summary: IHttpStatusSummary = {
    code,
    // codes come from the library's own lists, so both always exist
    description: String(getStatusDescription(code)),
    name: String(getStatusName(code)),
  };
  const className = STATUS_CLASS_MAP[code];
  if (className) {
    summary.className = className;
  }
  return summary;
};

/**
 * Lists registered HTTP status codes with their names, reason phrases and matching
 * http-error-kit classes, optionally filtered by class.
 *
 * @param {IListHttpStatusesOptions} [options] - Optional class and error-class filters.
 * @returns {IHttpStatusList} The matching status codes in ascending order.
 *
 * @example
 * ```typescript
 * import { listHttpStatuses } from "@wthek/mcp";
 *
 * const { statuses } = listHttpStatuses({ statusClass: "4xx", withErrorClassOnly: true });
 * statuses[0]; // { code: 400, name: "BAD_REQUEST", description: "Bad Request", className: "BadRequestError" }
 * ```
 */
export const listHttpStatuses = (
  options: IListHttpStatusesOptions = {},
): IHttpStatusList => {
  const classes = options.statusClass
    ? [options.statusClass]
    : (Object.keys(CODES_BY_CLASS) as StatusClassFilter[]);

  const statuses = classes
    .reduce<number[]>(
      (codes, statusClass) => codes.concat(CODES_BY_CLASS[statusClass]()),
      [],
    )
    .filter(
      (code) =>
        !options.withErrorClassOnly || STATUS_CLASS_MAP[code] !== undefined,
    )
    .map(toSummary);

  return { count: statuses.length, statuses };
};
