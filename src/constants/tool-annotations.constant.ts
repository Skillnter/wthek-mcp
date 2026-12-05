/**
 * MCP annotations shared by every @wthek tool. Each tool is a local, deterministic
 * lookup: nothing is written, nothing is fetched over the network, and repeated
 * calls return the same result.
 * @constant
 */
export const READ_ONLY_TOOL_ANNOTATIONS = {
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
  readOnlyHint: true,
} as const;
