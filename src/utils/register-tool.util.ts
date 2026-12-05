import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { IToolConfig } from "../interfaces";

/**
 * Registers a tool without letting TypeScript infer types through every zod schema,
 * which exhausts memory with this SDK and zod 3. Handler arguments stay typed via `TArgs`.
 *
 * @param {McpServer} server - The server to register the tool on.
 * @param {string} name - Tool name.
 * @param {IToolConfig} config - Title, description, schemas and annotations.
 * @param {Function} handler - Tool handler.
 */
export const registerTool = <TArgs>(
  server: McpServer,
  name: string,
  config: IToolConfig,
  handler: (args: TArgs) => Promise<CallToolResult>,
): void => {
  (
    server.registerTool as unknown as (
      name: string,
      config: IToolConfig,
      handler: (args: TArgs) => Promise<CallToolResult>,
    ) => unknown
  ).call(server, name, config, handler);
};
