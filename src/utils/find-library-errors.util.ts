import { getStatusCode } from "http-response-status-code";

// Imported from the files, not the constants index: the audit rules use this helper,
// and the index loads the audit rules.
import {
  ERROR_LIBRARY_ALIASES,
  ERROR_LIBRARY_PATTERNS,
} from "../constants/error-libraries.constant";
import { STATUS_CLASS_MAP } from "../constants/status-class-map.constant";
import type { IAuditReplacement, IErrorLibraryPattern } from "../interfaces";

/** "NotFoundError", "NotFoundException", "notFound" -> "notfound". */
const normalizeName = (name: string): string =>
  name.replace(/(?:Error|Exception)$/, "").toLowerCase();

const CLASS_BY_NAME: Record<string, string> = Object.keys(
  STATUS_CLASS_MAP,
).reduce<Record<string, string>>((index, code) => {
  const className = STATUS_CLASS_MAP[Number(code)];
  index[normalizeName(className)] = className;
  return index;
}, {});

const classForStatusName = (statusName: string): string | undefined => {
  try {
    return STATUS_CLASS_MAP[getStatusCode(statusName)];
  } catch {
    return undefined;
  }
};

const classForName = (name: string): string | undefined => {
  const key = normalizeName(name);
  return CLASS_BY_NAME[key] ?? STATUS_CLASS_MAP[ERROR_LIBRARY_ALIASES[key]];
};

/**
 * Resolves the http-error-kit class for one match, or `undefined` when there is none
 * (e.g. a custom NestJS exception or a Boom helper such as `isBoom`).
 */
const resolveClass = (
  capture: IErrorLibraryPattern["capture"],
  match: RegExpExecArray,
): string | undefined => {
  if (capture === "name") {
    return classForName(match[1]);
  }
  if (match[1]) {
    return STATUS_CLASS_MAP[Number(match[1])];
  }
  return classForStatusName(match[2]);
};

const findInLine = (text: string, line: number): IAuditReplacement[] => {
  const replacements: IAuditReplacement[] = [];
  for (const { capture, note, pattern } of ERROR_LIBRARY_PATTERNS) {
    pattern.lastIndex = 0;
    let match = pattern.exec(text);
    while (match) {
      const className = resolveClass(capture, match);
      if (className) {
        const replacement: IAuditReplacement = {
          from: match[0],
          line,
          to: `new ${className}(`,
        };
        if (note) {
          replacement.note = note;
        }
        replacements.push(replacement);
      }
      match = pattern.exec(text);
    }
  }
  return replacements;
};

/**
 * Finds errors created with http-errors, Boom or NestJS exceptions, with the exact
 * http-error-kit replacement for each.
 *
 * @param {string} code - Source code to scan.
 * @returns {IAuditReplacement[]} One replacement per match, in line order.
 *
 * @example
 * ```typescript
 * findLibraryErrorReplacements('throw Boom.notFound("User not found");');
 * // [{ line: 1, from: "Boom.notFound(", to: "new NotFoundError(" }]
 * ```
 */
export const findLibraryErrorReplacements = (
  code: string,
): IAuditReplacement[] =>
  code
    .split(/\r?\n/)
    .reduce<
      IAuditReplacement[]
    >((all, text, index) => all.concat(findInLine(text, index + 1)), []);
