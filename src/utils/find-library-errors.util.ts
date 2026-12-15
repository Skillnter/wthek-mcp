import { getStatusCode } from "http-response-status-code";

// Imported from the files, not the constants index: the audit rules use this helper,
// and the index loads the audit rules.
import {
  ERROR_LIBRARY_ALIASES,
  ERROR_LIBRARY_PATTERNS,
} from "../constants/error-libraries.constant";
import {
  DEPRECATED_CLASS_NAMES,
  STATUS_CLASS_MAP,
} from "../constants/status-class-map.constant";
import type {
  IAuditReplacement,
  IErrorLibraryPattern,
  IScannedCode,
} from "../interfaces";
import { scanCode } from "./scan-code.util";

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
// 1.x kit names, which other libraries share (e.g. NestJS's
// UnprocessableEntityException), map to the 2.x class.
for (const [oldName, newName] of Object.entries(DEPRECATED_CLASS_NAMES)) {
  CLASS_BY_NAME[normalizeName(oldName)] = newName;
}

const classForStatusName = (statusName: string): string | undefined => {
  const code = getStatusCode(statusName);
  return code === undefined ? undefined : STATUS_CLASS_MAP[code];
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

/**
 * Matches one line of masked code (so comments and strings never match) and
 * reports the original text of each match.
 */
const findInLine = (
  masked: string,
  raw: string,
  line: number,
  replacements: IAuditReplacement[],
): void => {
  for (const { capture, note, pattern } of ERROR_LIBRARY_PATTERNS) {
    pattern.lastIndex = 0;
    let match = pattern.exec(masked);
    while (match) {
      const className = resolveClass(capture, match);
      if (className) {
        const replacement: IAuditReplacement = {
          from: raw.slice(match.index, match.index + match[0].length),
          line,
          to: `new ${className}(`,
        };
        if (note) {
          replacement.note = note;
        }
        replacements.push(replacement);
      }
      match = pattern.exec(masked);
    }
  }
};

/**
 * `findLibraryErrorReplacements` for code already prepared by `scanCode`.
 */
export const findLibraryErrorReplacementsIn = (
  source: IScannedCode,
): IAuditReplacement[] => {
  const rawLines = source.code.split("\n");
  const maskedLines = source.masked.split("\n");
  const replacements: IAuditReplacement[] = [];
  for (let index = 0; index < maskedLines.length; index++) {
    findInLine(maskedLines[index], rawLines[index], index + 1, replacements);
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
): IAuditReplacement[] => findLibraryErrorReplacementsIn(scanCode(code));
