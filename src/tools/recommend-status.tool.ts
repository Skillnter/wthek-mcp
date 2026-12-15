import { getStatusDescription, getStatusName } from "http-response-status-code";

import {
  STATUS_CLASS_MAP,
  STATUS_HEADERS_MAP,
  STATUS_SCENARIOS,
} from "../constants";
import type {
  IStatusRecommendation,
  IStatusRecommendationResult,
  IStatusScenario,
} from "../interfaces";

const MAX_RECOMMENDATIONS = 3;

/**
 * Lowercases text and turns punctuation into single spaces, padded on both sides,
 * so keywords can be matched as whole words: "Doesn't exist!" -> " doesn t exist ".
 */
const normalize = (text: string): string =>
  ` ${text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;

interface IScoredScenario {
  matchedTerms: string[];
  order: number;
  scenario: IStatusScenario;
  score: number;
}

/**
 * Scores a scenario by its matched keywords; longer phrases count more because they
 * are more specific.
 */
const scoreScenario = (
  text: string,
  scenario: IStatusScenario,
  order: number,
): IScoredScenario => {
  const matchedTerms = scenario.keywords.filter(
    (keyword) => text.indexOf(normalize(keyword)) !== -1,
  );
  const score = matchedTerms.reduce(
    (total, term) => total + term.split(" ").length,
    0,
  );
  return { matchedTerms, order, scenario, score };
};

const toRecommendation = ({
  matchedTerms,
  scenario,
}: IScoredScenario): IStatusRecommendation => {
  const recommendation: IStatusRecommendation = {
    code: scenario.code,
    // scenario codes are all registered, so both always exist
    description: String(getStatusDescription(scenario.code)),
    insteadOf: scenario.insteadOf,
    matchedTerms,
    name: String(getStatusName(scenario.code)),
    reason: scenario.reason,
    recommendedHeaders: STATUS_HEADERS_MAP[scenario.code] ?? [],
  };
  const className = STATUS_CLASS_MAP[scenario.code];
  if (className) {
    recommendation.className = className;
  }
  return recommendation;
};

/**
 * Recommends error status codes for a situation described in plain words, with the
 * reason each fits and the statuses it is commonly confused with. Matching is by
 * keywords, not language understanding, so up to three candidates are returned for
 * the caller to choose from.
 *
 * @param {string} situation - What went wrong, e.g. "user is logged in but not allowed to delete".
 * @returns {IStatusRecommendationResult} Ranked recommendations, best first; empty when nothing matched.
 *
 * @example
 * ```typescript
 * import { recommendHttpStatus } from "@wthek/mcp";
 *
 * recommendHttpStatus("email already registered").recommendations[0].code; // 409
 * ```
 */
export const recommendHttpStatus = (
  situation: string,
): IStatusRecommendationResult => {
  const text = normalize(situation);
  const recommendations = STATUS_SCENARIOS.map((scenario, order) =>
    scoreScenario(text, scenario, order),
  )
    .filter((scored) => scored.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, MAX_RECOMMENDATIONS)
    .map(toRecommendation);

  const summary =
    recommendations.length > 0
      ? `Best match: ${recommendations[0].code} ${recommendations[0].description}. Matching is keyword-based; check the reason and insteadOf notes before choosing.`
      : 'No status matched. Describe what went wrong in other words (e.g. "user is not logged in", "email already registered", "payment provider timed out"), or call list_http_statuses to browse all codes.';

  return { recommendations, summary };
};
