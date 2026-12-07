import {
  REQUIRED_RESPONSE_HEADERS,
  RETRYABLE_STATUSES,
  checkErrorResponse,
} from "../src";

const JSON_HEADERS = { "Content-Type": "application/json" };
const rules = (result: ReturnType<typeof checkErrorResponse>): string[] =>
  result.findings.map((finding) => finding.rule);

describe("*** Testing checkErrorResponse ***", () => {
  it("should pass a correct Problem Details response", () => {
    const result = checkErrorResponse({
      body: JSON.stringify({
        detail: "User 7 not found",
        status: 404,
        title: "Not Found",
        type: "about:blank",
      }),
      headers: { "content-type": "application/problem+json" },
      status: 404,
    });

    expect(result).toEqual({
      className: "NotFoundError",
      findings: [],
      findingsCount: 0,
      isProblemDetails: true,
      name: "NOT_FOUND",
      retryAdvice: "Do not retry unchanged; fix the request first.",
      retryable: false,
      status: 404,
      summary: "404 Not Found: No problems found in this error response.",
    });
  });

  it("should flag required headers by RFC strength, matching names in any case", () => {
    const missing = checkErrorResponse({
      body: "{}",
      headers: JSON_HEADERS,
      status: 401,
    });
    expect(missing.findings[0]).toEqual(
      expect.objectContaining({
        rule: "missing-required-header",
        severity: "high",
      }),
    );
    expect(missing.findings[0].suggestion).toContain("setHeaders");

    const advised = checkErrorResponse({
      body: "{}",
      headers: JSON_HEADERS,
      status: 429,
    });
    expect(advised.findings[0].severity).toBe("medium");

    const present = checkErrorResponse({
      body: "{}",
      headers: { " ALLOW ": "GET", ...JSON_HEADERS },
      status: 405,
    });
    expect(present.findings).toEqual([]);
    expect(Object.keys(REQUIRED_RESPONSE_HEADERS).map(Number)).toEqual([
      401, 405, 407, 429, 503,
    ]);
  });

  it("should validate Retry-After and advise how to retry", () => {
    const seconds = checkErrorResponse({
      body: "{}",
      headers: { "Retry-After": "120", ...JSON_HEADERS },
      status: 429,
    });
    expect(seconds.findings).toEqual([]);
    expect(seconds.retryable).toBe(true);
    expect(seconds.retryAdvice).toBe(
      "Retry after the Retry-After delay (120).",
    );

    const date = checkErrorResponse({
      body: "{}",
      headers: {
        "Retry-After": "Wed, 21 Oct 2026 07:28:00 GMT",
        ...JSON_HEADERS,
      },
      status: 503,
    });
    expect(date.findings).toEqual([]);

    const invalid = checkErrorResponse({
      body: "{}",
      headers: { "Retry-After": "soon", ...JSON_HEADERS },
      status: 503,
    });
    expect(rules(invalid)).toEqual(["invalid-retry-after"]);
    expect(
      checkErrorResponse({ body: "{}", headers: JSON_HEADERS, status: 503 })
        .retryAdvice,
    ).toContain("gives no Retry-After");
  });

  it.each([
    [502, true, "exponential backoff"],
    [401, false, "fresh credentials"],
    [500, false, "may not be temporary"],
    [422, false, "fix the request first"],
    [200, false, "Not an error"],
  ])("should give retry advice for %p", (status, retryable, advice) => {
    const result = checkErrorResponse({
      body: "{}",
      headers: JSON_HEADERS,
      status,
    });
    expect(result.retryable).toBe(retryable);
    expect(result.retryAdvice).toContain(advice);
    expect(RETRYABLE_STATUSES.indexOf(status) !== -1).toBe(retryable);
  });

  it("should flag a body status that differs from the response status", () => {
    const result = checkErrorResponse({
      body: JSON.stringify({ message: "Slow down", statusCode: 400 }),
      headers: JSON_HEADERS,
      status: 429,
    });
    expect(result.findings).toContainEqual(
      expect.objectContaining({
        message: "The body says statusCode 400 but the response status is 429.",
        rule: "status-mismatch",
      }),
    );

    const same = checkErrorResponse({
      body: JSON.stringify({ status: 404 }),
      headers: JSON_HEADERS,
      status: 404,
    });
    expect(same.findings).toEqual([]);

    const appCode = checkErrorResponse({
      body: JSON.stringify({ code: 10234 }),
      headers: JSON_HEADERS,
      status: 400,
    });
    expect(appCode.findings).toEqual([]);
  });

  it("should check Problem Details found by members", () => {
    const result = checkErrorResponse({
      body: JSON.stringify({
        status: "404",
        title: "Not Found",
        type: "about:blank",
      }),
      headers: JSON_HEADERS,
      status: 404,
    });

    expect(result.isProblemDetails).toBe(true);
    expect(rules(result)).toEqual([
      "invalid-problem-details",
      "problem-details-content-type",
    ]);
    expect(result.findings[0].message).toContain("status");
    expect(result.findings[1].message).toContain('"application/json"');
  });

  it("should not treat other JSON as Problem Details", () => {
    expect(
      checkErrorResponse({
        body: JSON.stringify({ title: "x" }),
        headers: JSON_HEADERS,
        status: 400,
      }).isProblemDetails,
    ).toBe(false);
    expect(
      checkErrorResponse({ body: "[1, 2]", headers: JSON_HEADERS, status: 400 })
        .findings,
    ).toEqual([]);
  });

  it("should check the body against its Content-Type", () => {
    expect(
      rules(checkErrorResponse({ body: "{}", headers: {}, status: 400 })),
    ).toEqual(["missing-content-type"]);
    expect(
      rules(
        checkErrorResponse({
          body: "<html>Bad gateway</html>",
          headers: JSON_HEADERS,
          status: 502,
        }),
      ),
    ).toEqual(["invalid-json-body"]);
    expect(
      rules(
        checkErrorResponse({
          body: "{}",
          headers: { "Content-Type": "text/html" },
          status: 400,
        }),
      ),
    ).toEqual(["content-type-mismatch"]);
    expect(
      checkErrorResponse({
        body: "Bad request",
        headers: { "Content-Type": "text/plain" },
        status: 400,
      }).findings,
    ).toEqual([]);
    expect(
      checkErrorResponse({
        body: JSON.stringify({ type: "about:blank", title: "Bad" }),
        headers: {},
        status: 400,
      }).findings[1].message,
    ).toContain('"missing"');
  });

  it.each([
    [
      "Node.js in JSON",
      JSON.stringify({
        error: "Error: boom\n    at handler (/srv/src/user.js:10:5)",
      }),
    ],
    [
      "Java in JSON",
      JSON.stringify({
        trace: "NullPointerException\n\tat com.x.Users.find(Users.java:42)",
      }),
    ],
    [
      "Python",
      JSON.stringify({
        trace: "Traceback (most recent call last):\n  File app.py",
      }),
    ],
    [
      ".NET",
      JSON.stringify({
        trace: "Exception\n   at App.Users.Find(Int32 id) in Users.cs:line 12",
      }),
    ],
    ["PHP", JSON.stringify({ trace: "#0 /srv/index.php(12): run()" })],
  ])("should flag a %s stack trace", (_label, body) => {
    expect(
      rules(checkErrorResponse({ body, headers: JSON_HEADERS, status: 500 })),
    ).toContain("stack-trace-leak");
  });

  it("should flag internal details, more strongly on server errors", () => {
    const body = JSON.stringify({
      message: "duplicate key value violates unique constraint",
    });
    expect(
      checkErrorResponse({ body, headers: JSON_HEADERS, status: 500 })
        .findings[0].severity,
    ).toBe("high");
    expect(
      checkErrorResponse({ body, headers: JSON_HEADERS, status: 409 })
        .findings[0].severity,
    ).toBe("medium");
    expect(
      checkErrorResponse({
        body: JSON.stringify({ message: "Retry at 10:05:33" }),
        headers: JSON_HEADERS,
        status: 500,
      }).findings,
    ).toEqual([]);
  });

  it("should flag empty error bodies but not empty success bodies", () => {
    expect(rules(checkErrorResponse({ status: 404 }))).toEqual([
      "empty-error-body",
    ]);
    expect(rules(checkErrorResponse({ status: 204 }))).toEqual([
      "not-an-error-status",
    ]);
  });

  it("should flag statuses that are not registered or not errors", () => {
    const unregistered = checkErrorResponse({
      body: "{}",
      headers: JSON_HEADERS,
      status: 499,
    });
    expect(unregistered.findings[0]).toEqual(
      expect.objectContaining({ rule: "unregistered-status", severity: "low" }),
    );
    expect(unregistered.name).toBeUndefined();
    expect(unregistered.summary).toBe(
      "Found 1 problem(s): 0 high, 0 medium, 1 low.",
    );

    expect(checkErrorResponse({ status: 999 }).findings[0].severity).toBe(
      "high",
    );

    const success = checkErrorResponse({
      body: JSON.stringify({ error: "failed" }),
      headers: JSON_HEADERS,
      status: 200,
    });
    expect(rules(success)).toEqual(["not-an-error-status"]);
    expect(success.name).toBe("OK");
    expect(success.className).toBeUndefined();
  });
});
