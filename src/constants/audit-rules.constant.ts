import type { IAuditRuleDefinition, IScannedCode } from "../interfaces";
// Imported from the files, not the utils index, which loads this file's
// dependents.
import {
  around,
  catchBlocks,
  coverage,
  errorHandlers,
  errorStatusLines,
  hasIn,
  type ICodeSpan,
  inner,
  linesOf,
  positionsOf,
  promiseCatches,
  responseSpans,
  spansOf,
  uniqueLines,
} from "../utils/audit-checks.util";
import { findLibraryErrorReplacementsIn } from "../utils/find-library-errors.util";
import { firstIn } from "../utils/scan-code.util";

const LOG_CALL =
  /\b(?:console|logger|log)\s*\.\s*(?:error|warn|log|info|debug|trace)\s*\(/g;
/** What hands an error on: rethrow, next(err), reject, a response, a return. */
const PROPAGATION =
  /\bthrow\b|\bnext\s*\(|\breject\s*\(|\breturn\b|\b(?:res|response|reply)\s*\.|\bctx\s*\.\s*(?:body|status|throw|response)\b|\bc\s*\.\s*(?:json|text|body|html)\s*\(|\bset\s*\.\s*status\b|\bprocess\s*\.\s*exit\b|\b(?:callback|cb|done)\s*\(/g;
const NEW_ERROR = /\bnew\s+\w*Error\s*\(/g;
const HEADERS_SENT = /\bheadersSent\b/g;
const THROW = /\bthrow\b/g;
const TO_MCP_TOOL_RESULT = /\btoMcpToolResult\b/g;
const IS_ERROR = /\bisError\b/g;
const FROM_MCP_ERROR = /\bfromMcpError\b/g;
const STACK = /\.\s*stack\b/g;
const DEV_ONLY = /NODE_ENV|\bisDev\w*|\bisProd\w*|\bdebug\b/i;
const EMPTY_CALLBACK =
  /^\s*(?:async\s*)?(?:(?:\(\s*[\w$]*\s*\)|[\w$]+)\s*=>\s*(?:\{\s*\}|undefined|null|void\s+0)|function\s*[\w$]*\s*\(\s*[\w$]*\s*\)\s*\{\s*\})\s*$/;

/** Scopes where an error is handled: catch blocks, `.catch()` and error handlers. */
const errorScopes = (source: IScannedCode): ICodeSpan[] => [
  ...catchBlocks(source),
  ...promiseCatches(source),
  ...errorHandlers(source),
];

/** The function body around an index, or the whole snippet at the top level. */
const functionAround = (source: IScannedCode, index: number): ICodeSpan => {
  const open = source.enclosingFunction(index);
  return open === -1
    ? { close: source.masked.length, open: -1, start: 0 }
    : { close: source.pairs[open], open, start: open };
};

/**
 * Standard audit rules for HTTP error handling in Node.js applications. Each
 * rule reads code prepared by `scanCode`, so comments and strings never match,
 * and checks the block or function a finding is in, not the whole snippet.
 * @constant
 *
 * @example
 * ```typescript
 * import { AUDIT_RULES, scanCode } from "@wthek/mcp";
 *
 * const source = scanCode(sourceCode);
 * for (const rule of AUDIT_RULES) {
 *   const lines = rule.findLines(source);
 *   if (lines.length > 0) console.log(rule.rule, lines);
 * }
 * ```
 */
export const AUDIT_RULES: IAuditRuleDefinition[] = [
  {
    description:
      "Error response written by hand: an error status set directly on the Express response.",
    findLines: (source) =>
      errorStatusLines(
        source,
        /\b(?:res|response)\s*\.\s*(?:status|sendStatus)\s*\(/g,
      ),
    rule: "no-manual-status-json",
    severity: "high",
    suggestion:
      "Throw structured http-error-kit classes (e.g. NotFoundError, BadRequestError) and delegate serialization to @wthek middleware.",
  },
  {
    description:
      "Generic Error instantiated or thrown in application code without an HTTP status code.",
    findLines: (source) =>
      linesOf(
        source,
        /\bnew\s+(?:Error|TypeError|RangeError|EvalError|ReferenceError)\s*\(|\bthrow\s+Error\s*\(/g,
      ),
    rule: "no-generic-error-throw",
    severity: "medium",
    suggestion:
      "Replace generic Error with named error classes from http-error-kit (e.g. new BadRequestError(), new InternalServerError()).",
  },
  {
    description:
      "A string, number or plain object is thrown: it has no stack trace and no status, so error middleware can only answer 500.",
    findLines: (source) =>
      linesOf(source, /\bthrow\s+(?:["'`]|-?\d|\{|null\b|undefined\b)/g),
    rule: "no-throw-literal",
    severity: "medium",
    suggestion:
      'Throw an http-error-kit class instead, e.g. throw new BadRequestError("Name is required").',
  },
  {
    description:
      "Error response written by hand in a Fastify handler: an error status set directly on the reply.",
    findLines: (source) =>
      errorStatusLines(source, /\breply\s*\.\s*(?:status|code)\s*\(/g),
    rule: "no-manual-fastify-code-send",
    severity: "high",
    suggestion:
      "Register @wthek/fastify-middleware and throw http-error-kit errors directly in route handlers.",
  },
  {
    description:
      "Custom Express error middleware does not check `res.headersSent` before writing the response.",
    findLines: (source) =>
      uniqueLines(
        errorHandlers(source)
          .filter((handler) => !hasIn(source, HEADERS_SENT, handler))
          .map((handler) => source.lineAt(handler.start)),
      ),
    rule: "require-headers-sent-check",
    severity: "high",
    suggestion:
      "Delegate error handling to @wthek/express-middleware which handles headersSent safety automatically, or add `if (res.headersSent) return next(err);`.",
  },
  {
    description:
      "Error stack trace sent in a response: it reveals file paths, dependencies and code structure to clients.",
    findLines: (source) => {
      const stacks = positionsOf(source, STACK);
      if (stacks.length === 0) return [];
      const sent = coverage(source.masked.length, responseSpans(source));
      return uniqueLines(
        stacks
          .filter(
            (index) => sent(index) && !DEV_ONLY.test(around(source, index)),
          )
          .map(source.lineAt),
      );
    },
    rule: "no-stack-in-response",
    severity: "high",
    suggestion:
      "Log the stack on the server and send only the status and message. @wthek middleware with handleUnknownErrors: true masks unknown errors as 500.",
  },
  {
    description:
      "Error only logged: the catch block or error handler neither rethrows, passes it on nor responds.",
    findLines: (source) => {
      const logs = positionsOf(source, LOG_CALL);
      const swallowed = errorScopes(source)
        .filter((scope) => !hasIn(source, PROPAGATION, scope))
        .map((scope) => firstIn(logs, scope.open, scope.close))
        .filter((index) => index !== -1);
      // A new error created only to be logged.
      const logged = spansOf(source, LOG_CALL)
        .filter((call) => hasIn(source, NEW_ERROR, call))
        .map((call) => call.start);
      return uniqueLines([...swallowed, ...logged].map(source.lineAt));
    },
    rule: "no-swallowed-errors",
    severity: "medium",
    suggestion:
      "Propagate the error to centralized middleware or throw a KitHttpError instead of swallowing it in console.",
  },
  {
    description:
      "Empty catch: the error is discarded without a trace, so the request may hang or carry on with bad data.",
    findLines: (source) => {
      const empty = catchBlocks(source).filter(
        (block) =>
          inner(source, block).trim() === "" &&
          !/\/[/*]/.test(source.code.slice(block.open + 1, block.close)),
      );
      const emptyCallbacks = promiseCatches(source).filter(
        (call) =>
          call.close - call.open < 200 &&
          EMPTY_CALLBACK.test(inner(source, call)),
      );
      return uniqueLines(
        [...empty, ...emptyCallbacks].map((span) => source.lineAt(span.start)),
      );
    },
    rule: "no-empty-catch",
    severity: "medium",
    suggestion:
      "Rethrow the error, pass it to next(err), or throw an http-error-kit class. If ignoring it is intended, say why in a comment inside the block.",
  },
  {
    description:
      "Raw numeric HTTP status code used instead of type-safe constants.",
    findLines: (source) =>
      linesOf(
        source,
        /\b(?:res|response|reply)\s*\.\s*(?:status|sendStatus|code)\s*\(\s*[45]\d\d\s*\)/g,
      ),
    rule: "no-magic-status-codes",
    severity: "low",
    suggestion:
      "Import type-safe constants from http-response-status-code (e.g. NOT_FOUND, BAD_REQUEST, INTERNAL_SERVER_ERROR) instead of magic numbers.",
  },
  {
    description:
      "MCP error result built by hand, so agents get no consistent status or recovery metadata.",
    findLines: (source) => linesOf(source, /\bisError\s*:\s*true\b/g),
    rule: "no-manual-mcp-error-result",
    severity: "medium",
    suggestion:
      "Return toMcpToolResult(err) from @wthek/mcp-error-formatter. It builds the error result with readable text and _meta.error (category, status, retryable, recoveryHint).",
  },
  {
    description:
      "MCP tool handler throws without converting the error to a tool result, so the agent only gets the message.",
    findLines: (source) =>
      uniqueLines(
        spansOf(source, /\.\s*(?:registerTool|tool)\s*\(/g)
          .filter(
            (call) =>
              hasIn(source, THROW, call) &&
              !hasIn(source, TO_MCP_TOOL_RESULT, call),
          )
          .map((call) => source.lineAt(call.start)),
      ),
    rule: "require-mcp-tool-error-result",
    severity: "medium",
    suggestion:
      "Wrap the tool handler in try/catch and return toMcpToolResult(err) from @wthek/mcp-error-formatter in the catch.",
  },
  {
    description:
      "MCP tool call result is used without checking isError, so failed calls are treated as success.",
    findLines: (source) =>
      uniqueLines(
        positionsOf(source, /\.\s*callTool\s*\(/g)
          .filter(
            (index) => !hasIn(source, IS_ERROR, functionAround(source, index)),
          )
          .map(source.lineAt),
      ),
    rule: "require-mcp-is-error-check",
    severity: "high",
    suggestion:
      "Check result.isError after every callTool and throw fromMcpError(result) from @wthek/mcp-error-formatter when it is true.",
  },
  {
    description:
      "Failed MCP tool calls are handled by hand instead of being converted to HTTP errors.",
    findLines: (source) =>
      uniqueLines(
        positionsOf(source, /\.\s*callTool\s*\(/g)
          .filter((index) => {
            const scope = functionAround(source, index);
            return (
              hasIn(source, IS_ERROR, scope) &&
              !hasIn(source, FROM_MCP_ERROR, scope)
            );
          })
          .map(source.lineAt),
      ),
    rule: "use-from-mcp-error",
    severity: "medium",
    suggestion:
      "Throw fromMcpError(result) when isError is true and fromMcpError(err) in the catch. User-fixable upstream errors keep their status; other failures become 502, 503 or 504.",
  },
  {
    description:
      "Errors created with another HTTP error library (http-errors, Boom or NestJS exceptions) instead of http-error-kit classes.",
    findLines: (source) =>
      uniqueLines(
        findLibraryErrorReplacementsIn(source).map(
          (replacement) => replacement.line,
        ),
      ),
    findReplacements: findLibraryErrorReplacementsIn,
    rule: "prefer-http-error-kit-classes",
    severity: "low",
    suggestion:
      "Apply the replacements listed for this issue, so every error goes through the same @wthek middleware and response format.",
  },
];
