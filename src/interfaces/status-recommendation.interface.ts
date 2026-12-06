/**
 * A status that is often chosen by mistake, with the reason to prefer the recommended one.
 * @interface
 */
export interface IStatusAlternative {
  code: number;
  reason: string;
}

/**
 * A situation that a status code fits, matched by keywords.
 * @interface
 */
export interface IStatusScenario {
  code: number;
  /** Commonly confused statuses and when to use them instead. */
  insteadOf: IStatusAlternative[];
  /** Lowercase whole words or phrases that describe the situation. */
  keywords: string[];
  /** Why this status fits the situation. */
  reason: string;
}

/**
 * One recommended status for a described situation.
 * @interface
 */
export interface IStatusRecommendation {
  className?: string;
  code: number;
  description: string;
  insteadOf: IStatusAlternative[];
  matchedTerms: string[];
  name: string;
  reason: string;
  recommendedHeaders: string[];
}

/**
 * Result returned by `recommend_http_status`.
 * @interface
 */
export interface IStatusRecommendationResult {
  recommendations: IStatusRecommendation[];
  summary: string;
}
