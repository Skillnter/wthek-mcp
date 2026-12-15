import {
  ERROR_LIBRARY_ALIASES,
  ERROR_LIBRARY_PATTERNS,
  findLibraryErrorReplacements,
} from "../src";

const replace = (code: string): string[] =>
  findLibraryErrorReplacements(code).map(
    (r) => `${r.line}: ${r.from} -> ${r.to}`,
  );

describe("*** Testing findLibraryErrorReplacements ***", () => {
  it("should map http-errors calls by code and by name", () => {
    expect(
      replace(
        [
          'throw createError(404, "User not found");',
          "throw createHttpError(500);",
          "throw new createError.BadRequest();",
          "throw httpErrors.URITooLong();",
        ].join("\n"),
      ),
    ).toEqual([
      "1: createError(404,  -> new NotFoundError(",
      "2: createHttpError(500 -> new InternalServerError(",
      "3: new createError.BadRequest( -> new BadRequestError(",
      "4: httpErrors.URITooLong( -> new UriTooLongError(",
    ]);
  });

  it("should map Boom helpers, including names that differ from the class", () => {
    expect(
      replace(
        'throw Boom.notFound("x"); throw boom.badData("y"); throw Boom.badImplementation();',
      ),
    ).toEqual([
      "1: Boom.notFound( -> new NotFoundError(",
      "1: boom.badData( -> new UnprocessableContentError(",
      "1: Boom.badImplementation( -> new InternalServerError(",
    ]);
  });

  it("should map names shared with the kit's 1.x classes to the 2.x class", () => {
    const result = findLibraryErrorReplacements(
      "throw new UnprocessableEntityException();",
    );

    expect(result.map((r) => r.to)).toEqual(["new UnprocessableContentError("]);
  });

  it("should map NestJS exceptions and HttpException with a note", () => {
    const result = findLibraryErrorReplacements(
      [
        "throw new ForbiddenException();",
        "throw new PayloadTooLargeException();",
        'throw new HttpException("Taken", HttpStatus.CONFLICT);',
        'throw new HttpException("Slow down", 429);',
      ].join("\n"),
    );

    expect(result.map((r) => r.to)).toEqual([
      "new ForbiddenError(",
      "new ContentTooLargeError(",
      "new ConflictError(",
      "new TooManyRequestsError(",
    ]);
    expect(result[0].note).toBeUndefined();
    expect(result[2]).toEqual({
      from: "new HttpException(",
      line: 3,
      note: "Remove the status argument; the class sets it.",
      to: "new ConflictError(",
    });
  });

  it("should skip calls that have no http-error-kit class", () => {
    expect(
      replace(
        [
          "if (Boom.isBoom(err)) {}",
          "throw new ValidationException();",
          "throw createError(299);",
          'throw new HttpException("x", HttpStatus.NOT_A_STATUS);',
          'throw new HttpException("x", 299);',
          "throw new Error();",
        ].join("\n"),
      ),
    ).toEqual([]);
  });

  it("should export the alias map and patterns", () => {
    expect(ERROR_LIBRARY_ALIASES.serverunavailable).toBe(503);
    expect(ERROR_LIBRARY_PATTERNS.every((p) => p.pattern.global)).toBe(true);
  });
});
