import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { toMcpToolResult } from "@wthek/mcp-error-formatter";
import { UnprocessableContentError } from "http-error-kit";

/**
 * Wraps a successful result as both readable text and structured content.
 *
 * @param {T} result - The tool result object.
 * @returns {CallToolResult} MCP tool result.
 */
export const toolSuccess = <T extends object>(result: T): CallToolResult => ({
  content: [{ text: JSON.stringify(result, null, 2), type: "text" as const }],
  structuredContent: result as unknown as Record<string, unknown>,
});

/**
 * Builds a tool error result for an invalid argument, formatted by
 * @wthek/mcp-error-formatter so agents also get `_meta.error` diagnostics
 * (category, retryable, recovery hint).
 *
 * @param {string} message - Explanation of what went wrong.
 * @param {string} recoveryHint - What the agent should do next.
 * @returns {CallToolResult} MCP tool error result.
 */
export const toolFailure = (
  message: string,
  recoveryHint: string,
): CallToolResult =>
  toMcpToolResult(new UnprocessableContentError(message), {
    includeStatusCode: false,
    recoveryHint,
  }) as CallToolResult;
