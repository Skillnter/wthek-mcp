import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  READ_ONLY_TOOL_ANNOTATIONS,
  RECOVERY_HINTS,
  SUPPORTED_FRAMEWORKS,
  SUPPORTED_VALIDATORS,
} from "./constants";
import {
  auditErrorHandling,
  describeSupportedIntegrations,
  describeUnknownStatusQuery,
  getFrameworkRecipe,
  listSupportedIntegrations,
  lookupHttpStatus,
  resolveFramework,
  resolveValidator,
} from "./tools";
import { registerTool, toolFailure, toolSuccess } from "./utils";
import { VERSION } from "./version";

/**
 * Creates and configures the @wthek Model Context Protocol (MCP) server instance.
 * Registers error diagnostic, HTTP lookup, framework recipe and integration listing tools for AI coding agents.
 *
 * @returns {McpServer} Initialized McpServer instance.
 *
 * @example
 * ```typescript
 * import { createWthekMcpServer } from "@wthek/mcp";
 * import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
 *
 * const server = createWthekMcpServer();
 * const transport = new StdioServerTransport();
 * await server.connect(transport);
 * ```
 */
export const createWthekMcpServer = (): McpServer => {
  const server = new McpServer({
    name: "wthek-mcp",
    version: VERSION,
  });

  registerTool<{ query: string }>(
    server,
    "lookup_http_status",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "Look up HTTP status code",
      },
      description: [
        "Look up an HTTP status code and get its standard name, reason phrase, recommended response headers, RFC reference link, and the matching http-error-kit error class with a ready-to-use throw snippet.",
        'Accepts a 3-digit code ("404"), a status name in any case or spacing ("NOT_FOUND", "not found"), or an http-error-kit class name ("NotFoundError") for reverse lookup. Matching is exact after normalising case and spacing; there is no fuzzy matching.',
        "Use this when choosing which status code or error class to throw, or when explaining a code. Use get_framework_recipe instead to set up error handling in an app, and audit_error_handling to review existing code.",
        "Unknown input returns an error result explaining why, including the class (e.g. 2xx) of unregistered codes such as 299. Read-only, works offline, no authentication or rate limits.",
      ].join("\n\n"),
      inputSchema: {
        query: z
          .string()
          .describe(
            'HTTP status code (e.g. "404"), status name (e.g. "NOT_FOUND", "not found") or http-error-kit class name (e.g. "NotFoundError")',
          ),
      },
      outputSchema: {
        className: z
          .string()
          .optional()
          .describe("Matching http-error-kit class, if one exists"),
        code: z.number().describe("Numeric status code"),
        description: z.string().describe("Standard reason phrase"),
        exampleSnippet: z
          .string()
          .describe("Code that throws this status with http-error-kit"),
        isClientError: z.boolean().describe("True for 4xx codes"),
        isServerError: z.boolean().describe("True for 5xx codes"),
        name: z.string().describe("Status name, e.g. NOT_FOUND"),
        recommendedHeaders: z
          .array(z.string())
          .describe("Response headers this status should usually include"),
        rfcStandardUrl: z.string().describe("Reference page for this status"),
      },
      title: "Look up HTTP status code",
    },
    async ({ query }) => {
      try {
        return toolSuccess(lookupHttpStatus(query));
      } catch {
        return toolFailure(
          describeUnknownStatusQuery(query),
          RECOVERY_HINTS.STATUS_QUERY,
        );
      }
    },
  );

  registerTool<{ framework: string; validator: string }>(
    server,
    "get_framework_recipe",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "Get @wthek setup recipe",
      },
      description: [
        "Get a tested setup recipe for adding @wthek error handling to an app. @wthek is a family of npm packages that connect http-error-kit error classes to web frameworks, MCP servers and MCP clients, so thrown errors become consistent error responses.",
        "Returns JSON with: packages (exact npm names to install), code (copy-paste setup code), instructions (ordered steps), and the resolved framework and validator.",
        "Use this when wiring error handling into a new or existing app. If you are unsure which frameworks or validators are supported, call list_supported_integrations first. Use lookup_http_status for individual status codes and audit_error_handling to review existing code.",
        'Framework and validator names are case-insensitive and accept common aliases (e.g. "next", "cloudflare", "nest", "mcp-server"). Unsupported names return an error result listing the valid options; nothing is substituted. Omit validator if the app does not use zod, valibot or typebox. Read-only, works offline.',
      ].join("\n\n"),
      inputSchema: {
        framework: z
          .string()
          .describe(
            `Web framework or protocol: ${SUPPORTED_FRAMEWORKS.join(", ")}. Protocol integrations: mcp for errors in your own MCP server's tools, and mcp-client for an API that calls an MCP server or agent (use mcp-client together with the recipe for that API's web framework). Aliases such as next, nest, cloudflare, bun, deno, apollo, grpc and mcp-server are accepted.`,
          ),
        validator: z
          .string()
          .default("")
          .describe(
            `Optional validation library: ${SUPPORTED_VALIDATORS.join(", ")}. Leave empty if none is used.`,
          ),
      },
      outputSchema: {
        code: z.string().describe("Copy-paste setup code"),
        description: z.string().describe("What this recipe sets up"),
        framework: z.enum(SUPPORTED_FRAMEWORKS).describe("Resolved framework"),
        instructions: z.array(z.string()).describe("Ordered setup steps"),
        packages: z.array(z.string()).describe("Exact npm packages to install"),
        validator: z
          .enum(SUPPORTED_VALIDATORS)
          .optional()
          .describe("Resolved validator, if one was requested"),
      },
      title: "Get @wthek setup recipe",
    },
    async ({ framework, validator }) => {
      if (!resolveFramework(framework)) {
        return toolFailure(
          `Unsupported framework "${framework.trim()}". ${describeSupportedIntegrations()}`,
          RECOVERY_HINTS.UNSUPPORTED_INTEGRATION,
        );
      }
      if (validator.trim() && !resolveValidator(validator)) {
        return toolFailure(
          `Unsupported validator "${validator.trim()}". ${describeSupportedIntegrations()}`,
          RECOVERY_HINTS.UNSUPPORTED_INTEGRATION,
        );
      }
      return toolSuccess(getFrameworkRecipe(framework, validator));
    },
  );

  registerTool<Record<string, never>>(
    server,
    "list_supported_integrations",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "List supported integrations",
      },
      description: [
        "List every framework and validation library that get_framework_recipe supports, with accepted aliases and the @wthek npm package each one uses. Takes no arguments.",
        "Call this before get_framework_recipe when you are unsure whether a framework is supported or what name to pass. Read-only, works offline.",
      ].join("\n\n"),
      inputSchema: {},
      outputSchema: {
        frameworks: z
          .array(
            z.object({
              aliases: z.array(z.string()),
              name: z.enum(SUPPORTED_FRAMEWORKS),
              package: z.string(),
            }),
          )
          .describe("Supported frameworks"),
        validators: z
          .array(
            z.object({
              aliases: z.array(z.string()),
              name: z.enum(SUPPORTED_VALIDATORS),
              package: z.string(),
            }),
          )
          .describe("Supported validation libraries"),
      },
      title: "List supported integrations",
    },
    async () => toolSuccess(listSupportedIntegrations()),
  );

  registerTool<{ code: string }>(
    server,
    "audit_error_handling",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "Audit HTTP error handling",
      },
      description: [
        "Audit a code snippet for common HTTP error handling anti-patterns, such as manual status/json mutations, unhandled raw errors, generic Error throws and missing headersSent guards.",
        "Returns JSON with: hasIssues, issuesCount, summary, and issues (each with a rule id, severity high/medium/low, description and a suggested fix). An empty issues list means none of the known patterns matched, not that the code is correct.",
        "This is a fast pattern-based check, not a full AST parser or a replacement for review: expect occasional false positives and misses, and confirm findings by reading the code. Use get_framework_recipe for the recommended setup that fixes most findings, and lookup_http_status to pick the right error class.",
        "The snippet is analysed in memory only; nothing is executed, stored or sent anywhere.",
      ].join("\n\n"),
      inputSchema: {
        code: z
          .string()
          .describe(
            "Source code snippet to audit, e.g. a route handler or error middleware",
          ),
      },
      outputSchema: {
        codeSnippetLength: z.number().describe("Length of the audited snippet"),
        hasIssues: z.boolean().describe("True if any anti-pattern matched"),
        issues: z
          .array(
            z.object({
              description: z.string(),
              rule: z.string(),
              severity: z.enum(["high", "medium", "low"]),
              suggestion: z.string(),
            }),
          )
          .describe("Detected anti-patterns with suggested fixes"),
        issuesCount: z.number().describe("Number of detected anti-patterns"),
        summary: z.string().describe("One-line summary of the audit"),
      },
      title: "Audit HTTP error handling",
    },
    async ({ code }) => toolSuccess(auditErrorHandling(code)),
  );

  return server;
};
