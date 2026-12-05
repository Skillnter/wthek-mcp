import type { ToolAnnotations } from "@modelcontextprotocol/sdk/types.js";
import type { z } from "zod";

/**
 * Configuration used to register an MCP tool.
 * @interface
 */
export interface IToolConfig {
  annotations: ToolAnnotations;
  description: string;
  inputSchema: z.ZodRawShape;
  outputSchema: z.ZodRawShape;
  title: string;
}
