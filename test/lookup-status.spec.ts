import {
  DEPRECATED_CLASS_NAMES,
  describeUnknownStatusQuery,
  lookupHttpStatus,
  STATUS_CLASS_MAP,
} from "../src";

describe("*** Testing lookupHttpStatus ***", () => {
  it("should look up status code by numeric code", () => {
    const result = lookupHttpStatus(404);

    expect(result.code).toBe(404);
    expect(result.name).toBe("NOT_FOUND");
    expect(result.description).toBe("Not Found");
    expect(result.className).toBe("NotFoundError");
    expect(result.isClientError).toBe(true);
    expect(result.isServerError).toBe(false);
    expect(result.rfcStandardUrl).toBe(
      "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5",
    );
    expect(result.exampleSnippet).toContain(
      'import { NotFoundError } from "http-error-kit";',
    );
    expect(result.exampleSnippet).toContain(
      'throw new NotFoundError("Not Found");',
    );
  });

  it("should look up status code by string numeric code", () => {
    const result = lookupHttpStatus("401");

    expect(result.code).toBe(401);
    expect(result.name).toBe("UNAUTHORIZED");
    expect(result.className).toBe("UnauthorizedError");
    expect(result.recommendedHeaders).toEqual(["WWW-Authenticate"]);
    expect(result.isClientError).toBe(true);
  });

  it("should look up status code by uppercase and lowercase name", () => {
    const resUpper = lookupHttpStatus("TOO_MANY_REQUESTS");
    expect(resUpper.code).toBe(429);
    expect(resUpper.className).toBe("TooManyRequestsError");
    expect(resUpper.recommendedHeaders).toEqual(["Retry-After"]);

    const resLower = lookupHttpStatus("internal server error");
    expect(resLower.code).toBe(500);
    expect(resLower.className).toBe("InternalServerError");
    expect(resLower.isServerError).toBe(true);
  });

  it("should handle custom / non-standard status code without named class", () => {
    const result = lookupHttpStatus(200);

    expect(result.code).toBe(200);
    expect(result.className).toBeUndefined();
    expect(result.isClientError).toBe(false);
    expect(result.isServerError).toBe(false);
    expect(result.exampleSnippet).toContain(
      'import { KitHttpError } from "http-error-kit";',
    );
    expect(result.exampleSnippet).toContain(
      'throw new KitHttpError(200, "OK");',
    );
  });

  it("should reverse look up an http-error-kit class name in any case", () => {
    expect(lookupHttpStatus("NotFoundError").code).toBe(404);
    expect(lookupHttpStatus(" toomanyrequestserror ").code).toBe(429);
    expect(lookupHttpStatus("InternalServerError").name).toBe(
      "INTERNAL_SERVER_ERROR",
    );
  });

  it("should answer with the 2.x class name, also for 1.x names", () => {
    expect(lookupHttpStatus("413").className).toBe("ContentTooLargeError");
    expect(lookupHttpStatus("ContentTooLargeError").code).toBe(413);
    for (const [oldName, newName] of Object.entries(DEPRECATED_CLASS_NAMES)) {
      const result = lookupHttpStatus(oldName);
      expect(result.className).toBe(newName);
      expect(STATUS_CLASS_MAP[result.code]).toBe(newName);
    }
  });

  it("should accept names other libraries use for a status", () => {
    expect(lookupHttpStatus("payload too large").className).toBe(
      "ContentTooLargeError",
    );
    expect(lookupHttpStatus("PAYLOAD_TOO_LARGE").code).toBe(413);
    expect(lookupHttpStatus("PayloadTooLargeException").code).toBe(413);
    expect(lookupHttpStatus("request-entity-too-large").code).toBe(413);
    expect(() => lookupHttpStatus("constructor")).toThrow();
  });

  it("should accept surrounding whitespace on numeric codes", () => {
    expect(lookupHttpStatus(" 404 ").code).toBe(404);
  });

  it("should reject numbers followed by other characters", () => {
    expect(() => lookupHttpStatus("404abc")).toThrow();
  });

  it("should throw for unknown names and unregistered codes", () => {
    expect(() => lookupHttpStatus("foo bar")).toThrow();
    expect(() => lookupHttpStatus("299")).toThrow();
  });
});

describe("*** Testing describeUnknownStatusQuery ***", () => {
  it("should classify unregistered success codes by range", () => {
    const message = describeUnknownStatusQuery("299");
    expect(message).toContain("299 is not a registered HTTP status code");
    expect(message).toContain("success (2xx)");
    expect(message).toContain("like 200");
    expect(message).not.toContain("KitHttpError");
  });

  it("should suggest KitHttpError for unregistered error codes", () => {
    const client = describeUnknownStatusQuery(499);
    expect(client).toContain("client error (4xx)");
    expect(client).toContain('throw new KitHttpError(499, "<message>")');

    const server = describeUnknownStatusQuery("599");
    expect(server).toContain("server error (5xx)");
    expect(server).toContain("KitHttpError(599");
  });

  it("should explain codes outside the valid range", () => {
    expect(describeUnknownStatusQuery("999")).toBe(
      "999 is outside the valid HTTP status code range (100-599).",
    );
    expect(describeUnknownStatusQuery("42")).toContain("outside the valid");
  });

  it("should explain input that is not a code, name or class", () => {
    const message = describeUnknownStatusQuery(" foo bar ");
    expect(message).toContain('"foo bar" does not match');
    expect(message).toContain("NotFoundError");
  });

  it("should link each status to its specification, or unregistered ones to the IANA registry", () => {
    expect(lookupHttpStatus(429).rfcStandardUrl).toBe(
      "https://www.rfc-editor.org/rfc/rfc6585.html",
    );
    expect(lookupHttpStatus(419).rfcStandardUrl).toBe(
      "https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml",
    );
  });
});
