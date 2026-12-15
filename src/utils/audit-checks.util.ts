import { getStatusCode } from "http-response-status-code";

import type { IScannedCode } from "../interfaces";
import { findAll, firstIn } from "./scan-code.util";

/**
 * A bracketed region of the code: a block body or a call's arguments.
 * `open` and `close` are the indexes of the brackets; `start` is where the
 * construct begins, and its line is the one reported.
 */
export interface ICodeSpan {
  close: number;
  open: number;
  start: number;
}

/** Longest argument list read as a status or a parameter list. */
const SHORT = 300;

const cache = new WeakMap<IScannedCode, Map<RegExp, number[]>>();

/**
 * Sorted indexes of a global pattern's matches in the masked code, computed
 * once per snippet.
 */
export const positionsOf = (
  source: IScannedCode,
  pattern: RegExp,
): number[] => {
  let byPattern = cache.get(source);
  if (!byPattern) {
    byPattern = new Map();
    cache.set(source, byPattern);
  }
  let positions = byPattern.get(pattern);
  if (!positions) {
    positions = findAll(source.masked, pattern);
    byPattern.set(pattern, positions);
  }
  return positions;
};

/** Whether a pattern matches inside a span. */
export const hasIn = (
  source: IScannedCode,
  pattern: RegExp,
  span: ICodeSpan,
): boolean =>
  firstIn(positionsOf(source, pattern), span.open, span.close) !== -1;

/** Sorted, distinct line numbers. */
export const uniqueLines = (lines: number[]): number[] =>
  lines
    .slice()
    .sort((a, b) => a - b)
    .filter((line, index, sorted) => index === 0 || line !== sorted[index - 1]);

/** Lines of every match of a global pattern. */
export const linesOf = (source: IScannedCode, pattern: RegExp): number[] =>
  uniqueLines(positionsOf(source, pattern).map(source.lineAt));

/** Closing bracket for `open`, or the end of the code when it is unclosed. */
const closeOf = (source: IScannedCode, open: number): number => {
  const close = source.pairs[open];
  return close === -1 ? source.masked.length : close;
};

/**
 * Spans of a global pattern that ends with an opening bracket, such as a call
 * `res.json(` or a block `catch (e) {`.
 */
export const spansOf = (source: IScannedCode, pattern: RegExp): ICodeSpan[] => {
  const spans: ICodeSpan[] = [];
  pattern.lastIndex = 0;
  let match = pattern.exec(source.masked);
  while (match) {
    const open = match.index + match[0].length - 1;
    spans.push({ close: closeOf(source, open), open, start: match.index });
    match = pattern.exec(source.masked);
  }
  return spans;
};

/** Text between a span's brackets. */
export const inner = (source: IScannedCode, span: ICodeSpan): string =>
  source.masked.slice(span.open + 1, span.close);

/** Bodies of `catch` blocks. */
export const catchBlocks = (source: IScannedCode): ICodeSpan[] =>
  spansOf(source, /\bcatch\s*(?:\([^()]*\)\s*)?\{/g);

/** Arguments of promise `.catch(...)` calls. */
export const promiseCatches = (source: IScannedCode): ICodeSpan[] =>
  spansOf(source, /\.\s*catch\s*\(/g);

const ERROR_PARAM = /^\s*(?:_?err|_?error|e|ex|exception)\b/;
const REQUEST_PARAM = /^\s*_?(?:req|request)\b/;
const RESPONSE_PARAM = /^\s*_?(?:res|response)\b/;
const NEXT_PARAM = /^\s*_?next\b/;
const HANDLER_BODY = /^\s*(?::[^={};]*)?(?:=>)?\s*\{/;

/**
 * Bodies of Express-style error handlers: functions whose parameters are
 * `(err, req, res, next)`. The span starts at the parameter list.
 */
export const errorHandlers = (source: IScannedCode): ICodeSpan[] => {
  const handlers: ICodeSpan[] = [];
  for (const params of spansOf(source, /\(/g)) {
    if (params.close - params.open > SHORT) continue;
    const names = inner(source, params).split(",");
    if (
      names.length !== 4 ||
      !ERROR_PARAM.test(names[0]) ||
      !REQUEST_PARAM.test(names[1]) ||
      !RESPONSE_PARAM.test(names[2]) ||
      !NEXT_PARAM.test(names[3])
    ) {
      continue;
    }
    const after = params.close + 1;
    const body = HANDLER_BODY.exec(source.masked.slice(after, after + SHORT));
    if (body) {
      const open = after + body[0].length - 1;
      handlers.push({ close: closeOf(source, open), open, start: params.open });
    }
  }
  return handlers;
};

const ERROR_STATUS_REFERENCE =
  /\b(?:_?err|_?error|e|ex|exception)\s*\??\.\s*(?:status|statusCode)\b/;

/**
 * Whether a status argument is an error status: a 4xx/5xx literal, a 4xx/5xx
 * status name such as `NOT_FOUND` or `HttpStatus.NOT_FOUND`, or the status
 * of a caught error. Variables and 1xx-3xx statuses are not.
 */
export const isErrorStatusArgument = (argument: string): boolean => {
  const text = argument.slice(0, SHORT).trim();
  if (/^\d{3}$/.test(text)) {
    return Number(text) >= 400;
  }
  const name = /\b([A-Z][A-Z0-9_]*)$/.exec(text);
  const code = name ? getStatusCode(name[1]) : undefined;
  if (code !== undefined) {
    return code >= 400;
  }
  return ERROR_STATUS_REFERENCE.test(text);
};

/** Lines of status calls whose argument is an error status. */
export const errorStatusLines = (
  source: IScannedCode,
  pattern: RegExp,
): number[] =>
  uniqueLines(
    spansOf(source, pattern)
      .filter((call) => isErrorStatusArgument(inner(source, call)))
      .map((call) => source.lineAt(call.start)),
  );

const SEND_CALL = /\.\s*(?:json|send|end|write)\s*\(/g;
const RESPONSE_OBJECTS = ["res", "response", "reply"];
const FETCH_RESPONSE_CALL =
  /\b(?:c|ctx)\s*\.\s*(?:json|text|html|body)\s*\(|\bResponse\s*\.\s*json\s*\(|\bnew\s+Response\s*\(/g;
const BODY_ASSIGNMENT = /\bctx\s*\.\s*(?:response\s*\.\s*)?body\s*=(?!=)\s*/g;
/** Longest call chain followed back to its object, e.g. res.status().set(). */
const MAX_CHAIN = 20;

/**
 * The object a call chain starts from: `res` for `res.status(500).json(`,
 * given the index of the last `.`.
 */
export const chainRoot = (source: IScannedCode, dot: number): string => {
  const { masked } = source;
  let k = dot - 1;
  for (let link = 0; link < MAX_CHAIN; link++) {
    k = skipCallBack(source, spaceBack(masked, k));
    const end = k;
    while (k >= 0 && /[\w$]/.test(masked[k])) k--;
    const word = masked.slice(k + 1, end + 1);
    k = spaceBack(masked, k);
    if (masked[k] !== "." || word === "") return word;
    k--;
  }
  return "";
};

/** The index before the whitespace that ends at `k`. */
const spaceBack = (masked: string, k: number): number => {
  let i = k;
  while (i >= 0 && /\s/.test(masked[i])) i--;
  return i;
};

/** The index before a call's arguments that end at `k`, or `k`. */
const skipCallBack = (source: IScannedCode, k: number): number =>
  source.masked[k] === ")" && source.pairs[k] !== -1
    ? spaceBack(source.masked, source.pairs[k] - 1)
    : k;

/**
 * Regions of the code that are sent to the client: the arguments of response
 * calls and the value assigned to Koa's `ctx.body`.
 */
export const responseSpans = (source: IScannedCode): ICodeSpan[] => {
  const spans = [
    ...spansOf(source, SEND_CALL).filter((call) =>
      RESPONSE_OBJECTS.includes(chainRoot(source, call.start)),
    ),
    ...spansOf(source, FETCH_RESPONSE_CALL),
  ];
  BODY_ASSIGNMENT.lastIndex = 0;
  let match = BODY_ASSIGNMENT.exec(source.masked);
  while (match) {
    const value = match.index + match[0].length;
    const bracket = "{([".includes(source.masked[value]) ? value : -1;
    const lineEnd = source.masked.indexOf("\n", value);
    spans.push({
      close:
        bracket === -1
          ? lineEnd === -1
            ? source.masked.length
            : lineEnd
          : closeOf(source, bracket),
      open: value - 1,
      start: match.index,
    });
    match = BODY_ASSIGNMENT.exec(source.masked);
  }
  return spans;
};

/**
 * Whether each index is inside one of the spans, from one pass over a
 * difference array.
 */
export const coverage = (
  length: number,
  spans: ICodeSpan[],
): ((index: number) => boolean) => {
  const delta = new Int32Array(length + 1);
  for (const span of spans) {
    delta[span.open + 1]++;
    delta[Math.min(span.close, length)]--;
  }
  const covered = new Uint8Array(length);
  let depth = 0;
  for (let i = 0; i < length; i++) {
    depth += delta[i];
    covered[i] = depth > 0 ? 1 : 0;
  }
  return (index) => covered[index] === 1;
};

/** The masked code around an index, within a fixed distance. */
export const around = (source: IScannedCode, index: number): string =>
  source.masked.slice(Math.max(0, index - SHORT), index + SHORT);
