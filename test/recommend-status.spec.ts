import { STATUS_SCENARIOS, recommendHttpStatus } from "../src";
import { STATUS_SCENARIO_PRIORITY } from "../src/constants/status-scenarios.constant";

const topCode = (situation: string): number | undefined =>
  recommendHttpStatus(situation).recommendations[0]?.code;

describe("*** Testing recommendHttpStatus ***", () => {
  it.each([
    ["user is logged in but not allowed to delete this post", 403],
    ["user is logged in but cannot delete other users' posts", 403],
    ["user edits a post written by someone else", 403],
    ["JWT token expired", 401],
    ["email already registered", 409],
    ["request body is not valid JSON", 400],
    ["age must be between 18 and 99, validation failed", 422],
    ["the user does not exist", 404],
    ["product was deleted permanently", 410],
    ["too many requests from this IP", 429],
    ["database is down for maintenance", 503],
    ["payment provider timed out", 504],
    ["stripe API returned a 500", 502],
    ["file upload exceeds size limit", 413],
    ["ETag does not match, If-Match failed", 412],
    ["Content-Type is XML", 415],
    ["blocked by GDPR in this region", 451],
  ])("should recommend the right status for %p", (situation, code) => {
    expect(topCode(situation)).toBe(code);
  });

  it("should return full details with the confused alternatives", () => {
    const [best] = recommendHttpStatus(
      "Rate limited: too many requests",
    ).recommendations;

    expect(best).toEqual(
      expect.objectContaining({
        className: "TooManyRequestsError",
        code: 429,
        description: "Too Many Requests",
        name: "TOO_MANY_REQUESTS",
        recommendedHeaders: ["Retry-After"],
      }),
    );
    expect(best.matchedTerms).toEqual(["rate limited", "too many"]);
    expect(best.insteadOf.map((alt) => alt.code)).toEqual([503]);
  });

  it("should return both candidates for ambiguous wording, in table order", () => {
    const { recommendations, summary } = recommendHttpStatus(
      "user not authorized",
    );

    expect(recommendations.map((r) => r.code)).toEqual([401, 403]);
    expect(summary).toContain("Best match: 401 Unauthorized");
  });

  it("should return at most three candidates", () => {
    const situation = "not found, duplicate, rate limit, timeout, maintenance";
    expect(recommendHttpStatus(situation).recommendations).toHaveLength(3);
  });

  it("should match whole words only, ignoring case and punctuation", () => {
    expect(topCode("DOESN'T EXIST!")).toBe(404);
    expect(topCode("download the report")).toBeUndefined();
  });

  it("should explain what to do when nothing matches", () => {
    const result = recommendHttpStatus("the sky is blue");

    expect(result.recommendations).toEqual([]);
    expect(result.summary).toContain("list_http_statuses");
  });

  it("should leave className out for statuses without an http-error-kit class", () => {
    const original = STATUS_SCENARIOS.slice();
    STATUS_SCENARIOS.push({
      code: 226,
      insteadOf: [],
      keywords: ["zzz test"],
      reason: "test",
    });
    try {
      const custom = recommendHttpStatus("zzz test").recommendations[0];
      expect(custom.code).toBe(226);
      expect(custom.className).toBeUndefined();
      expect(custom.recommendedHeaders).toEqual([]);
    } finally {
      STATUS_SCENARIOS.splice(0, STATUS_SCENARIOS.length, ...original);
    }
  });

  it("should only use registered status codes in the scenario table", () => {
    for (const scenario of STATUS_SCENARIOS) {
      expect(scenario.code).toBeGreaterThanOrEqual(400);
      expect(scenario.code).toBeLessThan(600);
      expect(scenario.keywords.length).toBeGreaterThan(0);
      for (const keyword of scenario.keywords) {
        expect(keyword).toBe(
          keyword
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, " ")
            .trim(),
        );
      }
    }
  });

  it("should have exactly one scenario per prioritised status", () => {
    const codes = STATUS_SCENARIOS.map((scenario) => scenario.code);
    expect(codes).toEqual(STATUS_SCENARIO_PRIORITY);
    expect(new Set(codes).size).toBe(codes.length);
    expect(STATUS_SCENARIOS.every(Boolean)).toBe(true);
  });
});
