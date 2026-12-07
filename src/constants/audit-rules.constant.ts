import type { IAuditRuleDefinition } from "../interfaces";
import { findLibraryErrorReplacements } from "../utils/find-library-errors.util";

/**
 * Standard audit rules for HTTP error handling in Node.js applications.
 * @constant
 *
 * @example
 * ```typescript
 * import { AUDIT_RULES } from "@wthek/mcp";
 *
 * for (const rule of AUDIT_RULES) {
 *   if (rule.isMatch(sourceCode)) {
 *     console.log(`Detected rule violation: ${rule.rule}`);
 *   }
 * }
 * ```
 */
export const AUDIT_RULES: IAuditRuleDefinition[] = [
  {
    description:
      "Direct manual response status and JSON payload mutation detected in route handler.",
    isMatch: (code: string): boolean => {
      return /res\s*\.\s*(?:status|sendStatus)\s*\([\s\S]*?\)(?:\s*\.\s*(?:json|send|end)\s*\([\s\S]*?\))?/.test(
        code,
      );
    },
    linePattern: /\b(?:res|response)\s*\.\s*(?:status|sendStatus)\s*\(/,
    rule: "no-manual-status-json",
    severity: "high",
    suggestion:
      "Throw structured http-error-kit classes (e.g. NotFoundError, BadRequestError) and delegate serialization to @wthek middleware.",
  },
  {
    description:
      "Generic Error instantiated or thrown in application code without an HTTP status code.",
    isMatch: (code: string): boolean => {
      return /\b(?:throw\s+)?new\s+(?:Error|TypeError|RangeError|EvalError|ReferenceError)\s*\(|\bthrow\s+Error\s*\(/.test(
        code,
      );
    },
    linePattern:
      /\bnew\s+(?:Error|TypeError|RangeError|EvalError|ReferenceError)\s*\(|\bthrow\s+Error\s*\(/,
    rule: "no-generic-error-throw",
    severity: "medium",
    suggestion:
      "Replace generic Error with named error classes from http-error-kit (e.g. new BadRequestError(), new InternalServerError()).",
  },
  {
    description:
      "Manual reply status and send mutation detected in Fastify handler.",
    isMatch: (code: string): boolean => {
      return /reply\s*\.\s*(?:status|code)\s*\([\s\S]*?\)\s*\.\s*send/.test(
        code,
      );
    },
    linePattern: /\breply\s*\.\s*(?:status|code)\s*\(/,
    rule: "no-manual-fastify-code-send",
    severity: "high",
    suggestion:
      "Register @wthek/fastify-middleware and throw http-error-kit errors directly in route handlers.",
  },
  {
    description:
      "Custom Express error middleware does not verify `res.headersSent` before writing response.",
    isMatch: (code: string): boolean => {
      const isErrorHandler =
        /(?:\((?:err|error)[^,)]*,\s*(?:req|request)[^,)]*,\s*(?:res|response)[^,)]*,\s*next[^)]*\)\s*=>|function\s*\w*\s*\((?:err|error)[^,)]*,\s*(?:req|request)[^,)]*,\s*(?:res|response)[^,)]*,\s*next[^)]*\))/.test(
          code,
        );
      return isErrorHandler && !/headersSent/.test(code);
    },
    linePattern: /\(\s*(?:err|error)\b[^,)]*,\s*(?:req|request)\b/,
    rule: "require-headers-sent-check",
    severity: "high",
    suggestion:
      "Delegate error handling to @wthek/express-middleware which handles headersSent safety automatically, or add `if (res.headersSent) return next(err);`.",
  },
  {
    description:
      "Error logged via console without propagation or centralized dispatch.",
    isMatch: (code: string): boolean => {
      const logsError =
        /console\.(error|warn)\s*\(/.test(code) ||
        /console\.log\s*\([\s\S]*?(?:new\s+\w*Error|\b(?:err|error|exception)\b)[\s\S]*?\)/.test(
          code,
        );

      if (!logsError) {
        return false;
      }

      const hasPropagation =
        /throw\s+/.test(code) || /next\s*\(\s*(?:err|error|e)?\s*\)/.test(code);
      return !hasPropagation;
    },
    linePattern:
      /console\.(?:error|warn)\s*\(|console\.log\s*\(.*\b(?:err|error|exception)\b/,
    rule: "no-swallowed-errors",
    severity: "medium",
    suggestion:
      "Propagate the error to centralized middleware or throw a KitHttpError instead of swallowing it in console.",
  },
  {
    description:
      "Raw numeric HTTP status code used instead of type-safe constants.",
    isMatch: (code: string): boolean => {
      return (
        /res\s*\.\s*(?:status|sendStatus)\s*\(\s*(?:4\d\d|5\d\d)\s*\)/.test(
          code,
        ) ||
        /reply\s*\.\s*(?:status|code)\s*\(\s*(?:4\d\d|5\d\d)\s*\)/.test(code)
      );
    },
    linePattern:
      /\b(?:res|reply)\s*\.\s*(?:status|sendStatus|code)\s*\(\s*[45]\d\d\s*\)/,
    rule: "no-magic-status-codes",
    severity: "low",
    suggestion:
      "Import type-safe constants from http-response-status-code (e.g. NOT_FOUND, BAD_REQUEST, INTERNAL_SERVER_ERROR) instead of magic numbers.",
  },
  {
    description:
      "MCP error result built by hand, so agents get no consistent status or recovery metadata.",
    isMatch: (code: string): boolean => /\bisError\s*:\s*true\b/.test(code),
    linePattern: /\bisError\s*:\s*true\b/,
    rule: "no-manual-mcp-error-result",
    severity: "medium",
    suggestion:
      "Return toMcpToolResult(err) from @wthek/mcp-error-formatter. It builds the error result with readable text and _meta.error (category, status, retryable, recoveryHint).",
  },
  {
    description:
      "MCP tool handler throws without converting the error to a tool result, so the agent only gets the message.",
    isMatch: (code: string): boolean =>
      /\.(?:registerTool|tool)\s*\(/.test(code) &&
      /\bthrow\b/.test(code) &&
      !/\btoMcpToolResult\b/.test(code),
    linePattern: /\.(?:registerTool|tool)\s*\(/,
    rule: "require-mcp-tool-error-result",
    severity: "medium",
    suggestion:
      "Wrap the tool handler in try/catch and return toMcpToolResult(err) from @wthek/mcp-error-formatter in the catch.",
  },
  {
    description:
      "MCP tool call result is used without checking isError, so failed calls are treated as success.",
    isMatch: (code: string): boolean =>
      /\.callTool\s*\(/.test(code) && !/\bisError\b/.test(code),
    linePattern: /\.callTool\s*\(/,
    rule: "require-mcp-is-error-check",
    severity: "high",
    suggestion:
      "Check result.isError after every callTool and throw fromMcpError(result) from @wthek/mcp-error-formatter when it is true.",
  },
  {
    description:
      "Failed MCP tool calls are handled by hand instead of being converted to HTTP errors.",
    isMatch: (code: string): boolean =>
      /\.callTool\s*\(/.test(code) &&
      /\bisError\b/.test(code) &&
      !/\bfromMcpError\b/.test(code),
    linePattern: /\.callTool\s*\(/,
    rule: "use-from-mcp-error",
    severity: "medium",
    suggestion:
      "Throw fromMcpError(result) when isError is true and fromMcpError(err) in the catch. User-fixable upstream errors keep their status; other failures become 502, 503 or 504.",
  },
  {
    description:
      "Errors created with another HTTP error library (http-errors, Boom or NestJS exceptions) instead of http-error-kit classes.",
    findReplacements: findLibraryErrorReplacements,
    isMatch: (code: string): boolean =>
      findLibraryErrorReplacements(code).length > 0,
    rule: "prefer-http-error-kit-classes",
    severity: "low",
    suggestion:
      "Apply the replacements listed for this issue, so every error goes through the same @wthek middleware and response format.",
  },
];
