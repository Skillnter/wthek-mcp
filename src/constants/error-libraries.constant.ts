import type { IErrorLibraryPattern } from "../interfaces";

/**
 * Method and class names from other HTTP error libraries whose http-error-kit class
 * cannot be derived from the name itself, mapped to their status codes. Names that match
 * an http-error-kit class once the "Error"/"Exception" suffix is removed (e.g. Boom
 * `notFound`, NestJS `ForbiddenException`, http-errors `NotFound`) need no entry here.
 * @constant
 *
 * @example
 * ```typescript
 * import { ERROR_LIBRARY_ALIASES } from "@wthek/mcp";
 *
 * ERROR_LIBRARY_ALIASES.baddata; // 422 (Boom.badData)
 * ```
 */
export const ERROR_LIBRARY_ALIASES: Record<string, number> = {
  // Boom
  baddata: 422,
  badimplementation: 500,
  clienttimeout: 408,
  entitytoolarge: 413,
  illegal: 451,
  internal: 500,
  proxyauthrequired: 407,
  rangenotsatisfiable: 416,
  resourcegone: 410,
  serverunavailable: 503,
  teapot: 418,
  uritoolong: 414,
  // NestJS and http-errors
  misdirected: 421,
  payloadtoolarge: 413,
  requestentitytoolarge: 413,
  requesturitoolarge: 414,
  uritoolarge: 414,
};

/**
 * Patterns for errors created with other HTTP error libraries. Group 1 captures what
 * `capture` says: a status code, a method/class name, or (HttpException) a status code
 * in group 1 or a status name such as NOT_FOUND in group 2.
 * @constant
 */
export const ERROR_LIBRARY_PATTERNS: IErrorLibraryPattern[] = [
  {
    capture: "code",
    library: "http-errors",
    pattern:
      /\b(?:createError|createHttpError|httpErrors)\s*\(\s*(\d{3})\s*,?\s*/g,
  },
  {
    capture: "name",
    library: "http-errors",
    pattern:
      /(?:\bnew\s+)?\b(?:createError|createHttpError|httpErrors)\.([A-Z]\w*)\s*\(/g,
  },
  {
    capture: "name",
    library: "Boom",
    pattern: /\b[Bb]oom\.([a-z]\w*)\s*\(/g,
  },
  {
    capture: "name",
    library: "NestJS",
    pattern: /\bnew\s+([A-Z]\w*?)Exception\s*\(/g,
  },
  {
    capture: "codeOrStatusName",
    library: "NestJS",
    note: "Remove the status argument; the class sets it.",
    pattern:
      /\bnew\s+HttpException\s*\((?=[^)]*,\s*(?:(\d{3})|HttpStatus\.([A-Z_]+))\s*[,)])/g,
  },
];
