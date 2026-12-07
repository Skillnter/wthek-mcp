import type { IStatusScenario } from "../interfaces";
import { ACCESS_STATUS_SCENARIOS } from "./status-scenarios-access.constant";
import { REQUEST_STATUS_SCENARIOS } from "./status-scenarios-request.constant";
import { SERVER_STATUS_SCENARIOS } from "./status-scenarios-server.constant";

/**
 * Status codes in the order they win ties: the most common right answer first.
 * @constant
 */
export const STATUS_SCENARIO_PRIORITY = [
  400, 422, 401, 403, 404, 409, 429, 500, 502, 503, 504, 410, 405, 412, 428,
  413, 414, 415, 406, 402, 423, 451, 501, 408,
];

const ALL_SCENARIOS = [
  ...REQUEST_STATUS_SCENARIOS,
  ...ACCESS_STATUS_SCENARIOS,
  ...SERVER_STATUS_SCENARIOS,
];

/**
 * Situations each error status fits, matched by whole-word keywords, with the statuses
 * they are most often confused with. Ordered by `STATUS_SCENARIO_PRIORITY`, which breaks
 * ties between equally good matches. The entries live in three files by kind: request,
 * access and resource state, and server errors.
 * @constant
 *
 * @example
 * ```typescript
 * import { STATUS_SCENARIOS } from "@wthek/mcp";
 *
 * STATUS_SCENARIOS.find((s) => s.code === 409)?.reason;
 * ```
 */
export const STATUS_SCENARIOS: IStatusScenario[] = STATUS_SCENARIO_PRIORITY.map(
  (code) => ALL_SCENARIOS.filter((scenario) => scenario.code === code)[0],
);
