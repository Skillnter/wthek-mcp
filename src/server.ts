import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  READ_ONLY_TOOL_ANNOTATIONS,
  INPUT_LIMITS,
  INTEGRATION_KINDS,
  RECOVERY_HINTS,
  STATUS_CLASS_FILTERS,
  SUPPORTED_FRAMEWORKS,
  SUPPORTED_VALIDATORS,
} from "./constants";
import {
  auditErrorHandling,
  checkErrorResponse,
  describeSupportedIntegrations,
  describeUnknownStatusQuery,
  detectProjectSetup,
  getFrameworkRecipe,
  listHttpStatuses,
  listSupportedIntegrations,
  lookupHttpStatus,
  recommendHttpStatus,
  resolveFramework,
  resolveValidator,
} from "./tools";
import type { IntegrationKind, StatusClassFilter } from "./interfaces";
import { FINDING_FIELDS } from "./schemas";
import { registerTool, toolFailure, toolSuccess } from "./utils";
import { VERSION } from "./version";

/**
 * Creates and configures the @wthek Model Context Protocol (MCP) server instance.
 * Registers HTTP status lookup, listing and recommendation, project detection, framework recipe,
 * integration listing, error-handling audit and error response check tools for AI coding agents.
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
        'Accepts a 3-digit code ("404"), a status name in any case or spacing ("NOT_FOUND", "not found"), an http-error-kit class name ("NotFoundError") for reverse lookup, or a name used by http-errors, Boom or NestJS ("payload too large"). Matching is exact after normalising case and spacing; there is no fuzzy matching.',
        "Use this when you know the code or name and need its details. Use recommend_http_status to pick a status from a described situation, list_http_statuses to browse all codes, get_framework_recipe to set up error handling, and audit_error_handling to review existing code.",
        "Unknown input returns an error result explaining why, including the class (e.g. 2xx) of unregistered codes such as 299. Read-only, works offline, no authentication or rate limits.",
      ].join("\n\n"),
      inputSchema: {
        query: z
          .string()
          .max(INPUT_LIMITS.query)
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
        rfcStandardUrl: z
          .string()
          .describe(
            "Specification that defines this status, from the IANA registry (the RFC section), or the registry itself for unregistered codes",
          ),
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

  registerTool<{
    statusClass?: StatusClassFilter;
    withErrorClassOnly: boolean;
  }>(
    server,
    "list_http_statuses",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "List HTTP status codes",
      },
      description: [
        "List registered HTTP status codes in bulk, each with its numeric code, status name, reason phrase and matching http-error-kit class (when one exists).",
        'Filter with statusClass ("1xx" to "5xx") and withErrorClassOnly (true lists only codes that have a named http-error-kit class, which are the ones you can throw directly). With no filters every registered code is listed (about 65 entries).',
        "Use this to browse or compare codes, or to see every error class available. For recommended headers, the RFC link and a throw snippet for one code, call lookup_http_status; to pick a code for a situation, call recommend_http_status. Read-only, works offline.",
      ].join("\n\n"),
      inputSchema: {
        statusClass: z
          .enum(STATUS_CLASS_FILTERS)
          .optional()
          .describe(
            'Only list this class: "1xx", "2xx", "3xx", "4xx" or "5xx". Omit for all.',
          ),
        withErrorClassOnly: z
          .boolean()
          .default(false)
          .describe(
            "True to list only codes that have a named http-error-kit class",
          ),
      },
      outputSchema: {
        count: z.number().describe("Number of listed codes"),
        statuses: z
          .array(
            z.object({
              className: z.string().optional(),
              code: z.number(),
              description: z.string(),
              name: z.string(),
            }),
          )
          .describe("Status codes in ascending order"),
      },
      title: "List HTTP status codes",
    },
    async ({ statusClass, withErrorClassOnly }) =>
      toolSuccess(listHttpStatuses({ statusClass, withErrorClassOnly })),
  );

  registerTool<{ situation: string }>(
    server,
    "recommend_http_status",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "Recommend an HTTP error status",
      },
      description: [
        'Recommend the HTTP error status for a situation described in plain words, e.g. "user is logged in but not allowed to delete this post" or "payment provider timed out".',
        "Returns up to 3 candidates, best first. Each has the code, status name, http-error-kit class, why it fits, recommended headers, the words that matched, and insteadOf: the statuses it is commonly confused with (such as 401 vs 403, 400 vs 422, 404 vs 410, 409 vs 422, 429 vs 503, 500 vs 502) and when to use those instead.",
        "Use this before choosing which error to throw. Matching is keyword-based, not language understanding: read the reasons and pick the candidate that fits. If nothing matches, the result is empty with a hint; rephrase, or browse with list_http_statuses. Use lookup_http_status for full details of the chosen code. Read-only, works offline.",
      ].join("\n\n"),
      inputSchema: {
        situation: z
          .string()
          .max(INPUT_LIMITS.situation)
          .describe(
            'What went wrong, in plain words, e.g. "email already registered"',
          ),
      },
      outputSchema: {
        recommendations: z
          .array(
            z.object({
              className: z.string().optional(),
              code: z.number(),
              description: z.string(),
              insteadOf: z.array(
                z.object({ code: z.number(), reason: z.string() }),
              ),
              matchedTerms: z.array(z.string()),
              name: z.string(),
              reason: z.string(),
              recommendedHeaders: z.array(z.string()),
            }),
          )
          .describe("Up to 3 candidates, best first"),
        summary: z
          .string()
          .describe("Best match, or a hint when nothing matched"),
      },
      title: "Recommend an HTTP error status",
    },
    async ({ situation }) => toolSuccess(recommendHttpStatus(situation)),
  );

  registerTool<{ packageJson: string }>(
    server,
    "detect_project_setup",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "Detect project setup",
      },
      description: [
        "Detect which web framework, validation library and http-error-kit or @wthek packages a project uses, from the text of its package.json.",
        "Returns JSON with: frameworks and validators found (with the dependencies that revealed them), installedPackages, recommendedRecipe (the framework and validator to pass to get_framework_recipe), missingPackages (what the recipe needs that is not installed), warnings (dependencies the recipes do not support, such as @oakserver/oak, with what to do instead), nextSteps and a summary.",
        "Call this first when adding or fixing error handling in an existing project, instead of guessing the framework. Pass the file contents unchanged. When several frameworks are found, higher-level ones come first (e.g. NestJS before Express). Invalid JSON returns an error result. The text is read in memory only; nothing is executed, stored or sent anywhere.",
      ].join("\n\n"),
      inputSchema: {
        packageJson: z
          .string()
          .max(INPUT_LIMITS.packageJson)
          .describe(
            "Full text of the project's package.json file, up to 200,000 characters",
          ),
      },
      outputSchema: {
        frameworks: z
          .array(
            z.object({
              detectedFrom: z.array(z.string()),
              name: z.enum(SUPPORTED_FRAMEWORKS),
            }),
          )
          .describe("Frameworks found, recommended first"),
        installedPackages: z
          .array(z.string())
          .describe("http-error-kit and @wthek packages already installed"),
        missingPackages: z
          .array(z.string())
          .describe(
            "Packages the recommended recipe needs that are not installed",
          ),
        nextSteps: z.array(z.string()).describe("What to do next, in order"),
        recommendedRecipe: z
          .object({
            framework: z.enum(SUPPORTED_FRAMEWORKS),
            validator: z.enum(SUPPORTED_VALIDATORS).optional(),
          })
          .optional()
          .describe(
            "Arguments for get_framework_recipe, when a framework was found",
          ),
        summary: z.string().describe("One-line summary"),
        validators: z
          .array(
            z.object({
              detectedFrom: z.array(z.string()),
              name: z.enum(SUPPORTED_VALIDATORS),
            }),
          )
          .describe("Validation libraries found"),
        warnings: z
          .array(
            z.object({
              framework: z.enum(SUPPORTED_FRAMEWORKS),
              message: z.string(),
              package: z.string(),
            }),
          )
          .describe(
            "Dependencies the recipes do not support, with what to do instead",
          ),
      },
      title: "Detect project setup",
    },
    async ({ packageJson }) => {
      try {
        return toolSuccess(detectProjectSetup(packageJson));
      } catch (error) {
        return toolFailure(
          (error as Error).message,
          RECOVERY_HINTS.PACKAGE_JSON,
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
        "Use this when wiring error handling into a new or existing app. To find the right framework and validator from the project itself, call detect_project_setup with its package.json first; to see every supported name, call list_supported_integrations. Use lookup_http_status for individual status codes and audit_error_handling to review existing code.",
        'Framework and validator names are case-insensitive and accept common aliases (e.g. "next", "cloudflare", "nest", "mcp-server"). Unsupported names return an error result listing the valid options; nothing is substituted. Omit validator if the app does not use zod, valibot or typebox. Read-only, works offline.',
      ].join("\n\n"),
      inputSchema: {
        framework: z
          .string()
          .max(INPUT_LIMITS.framework)
          .describe(
            `Web framework or protocol: ${SUPPORTED_FRAMEWORKS.join(", ")}. Protocol integrations: mcp for errors in your own MCP server's tools, and mcp-client for an API that calls an MCP server or agent (use mcp-client together with the recipe for that API's web framework). graphql is Apollo Server; use graphql-yoga for GraphQL Yoga. Aliases such as next, nest, cloudflare, bun, deno, apollo, yoga, grpc and mcp-server are accepted.`,
          ),
        validator: z
          .string()
          .max(INPUT_LIMITS.framework)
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

  registerTool<{ kind?: IntegrationKind }>(
    server,
    "list_supported_integrations",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "List supported integrations",
      },
      description: [
        'List every framework and validation library that get_framework_recipe supports, with accepted aliases and the @wthek npm package each one uses. Pass kind ("frameworks" or "validators") to get only that list; the other comes back empty. Omit it for both.',
        "Call this before get_framework_recipe when you are unsure whether a framework is supported or what name to pass. Read-only, works offline.",
      ].join("\n\n"),
      inputSchema: {
        kind: z
          .enum(INTEGRATION_KINDS)
          .optional()
          .describe(
            'Only list "frameworks" or "validators". Omit to list both.',
          ),
      },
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
    async ({ kind }) => toolSuccess(listSupportedIntegrations(kind)),
  );

  registerTool<{
    body: string;
    headers: Record<string, string>;
    status: number;
  }>(
    server,
    "check_error_response",
    {
      annotations: {
        ...READ_ONLY_TOOL_ANNOTATIONS,
        title: "Check an HTTP error response",
      },
      description: [
        "Check an HTTP error response that an API returned (status, headers and body) for problems clients will hit.",
        "Finds: missing required headers (WWW-Authenticate on 401, Allow on 405, Retry-After on 429/503), an invalid Retry-After, a status in the body that differs from the response status, a body that does not match its Content-Type, RFC 9457 Problem Details with wrong member types or content type, stack traces or internal details (database errors, file paths) leaking to clients, and empty error bodies.",
        "Returns JSON with: findings (rule, severity high/medium/low, message, suggestion), findingsCount, isProblemDetails, retryable, retryAdvice (whether and how a client should retry), the status name and http-error-kit class, and a summary.",
        "Use this when debugging an error response from a running API or a test, or before documenting one. Use audit_error_handling to review the code that produced it. The response is analysed in memory only; nothing is executed, stored or sent anywhere.",
      ].join("\n\n"),
      inputSchema: {
        body: z
          .string()
          .max(INPUT_LIMITS.body)
          .default("")
          .describe(
            "Raw response body text, unchanged, up to 300,000 characters. Leave empty if there is no body.",
          ),
        headers: z
          .record(
            z.string().max(INPUT_LIMITS.headerName),
            z.string().max(INPUT_LIMITS.headerValue),
          )
          .default({})
          .describe(
            'Response headers as name/value pairs, e.g. { "Content-Type": "application/json" }. Names are case-insensitive.',
          ),
        status: z
          .number()
          .int()
          .describe("HTTP status code of the response, e.g. 429"),
      },
      outputSchema: {
        className: z
          .string()
          .optional()
          .describe("Matching http-error-kit class, if one exists"),
        findings: z
          .array(
            z.object({
              ...FINDING_FIELDS,
              message: z.string(),
            }),
          )
          .describe("Problems found, with fixes"),
        findingsCount: z.number().describe("Number of problems found"),
        isProblemDetails: z
          .boolean()
          .describe("True if the body is RFC 9457 Problem Details"),
        name: z
          .string()
          .optional()
          .describe("Status name, e.g. TOO_MANY_REQUESTS"),
        retryable: z
          .boolean()
          .describe("True if a client may retry automatically"),
        retryAdvice: z
          .string()
          .describe("Whether and how a client should retry"),
        status: z.number().describe("The checked status code"),
        summary: z.string().describe("One-line summary"),
      },
      title: "Check an HTTP error response",
    },
    async ({ body, headers, status }) =>
      toolSuccess(checkErrorResponse({ body, headers, status })),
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
        "Audit a code snippet for common HTTP error handling anti-patterns, such as error responses written by hand, generic Error throws, thrown strings and objects, swallowed errors, empty catch blocks, stack traces sent to clients and missing headersSent guards.",
        "Also finds errors created with http-errors, Boom or NestJS exceptions and lists exact http-error-kit replacements (line, from, to). Also checks MCP code: hand-built error results, tool handlers that throw without a tool result, and MCP tool calls whose failures are not checked or not converted to HTTP errors.",
        "Returns JSON with: hasIssues, issuesCount, summary, and issues (each with a rule id, severity high/medium/low, description, a suggested fix and the 1-based snippet lines where it was found; for something missing, the line of the handler or call it is missing from). An empty issues list means none of the known patterns matched, not that the code is correct.",
        "This is a fast pattern-based check, not a full AST parser or a replacement for review: it ignores comments and strings and checks the block or function each finding is in, but expect occasional false positives and misses, and confirm findings by reading the code. Use get_framework_recipe for the recommended setup that fixes most findings, and lookup_http_status to pick the right error class.",
        "The snippet is analysed in memory only; nothing is executed, stored or sent anywhere.",
      ].join("\n\n"),
      inputSchema: {
        code: z
          .string()
          .max(INPUT_LIMITS.code)
          .describe(
            "Source code snippet to audit, e.g. a route handler or error middleware, up to 300,000 characters",
          ),
      },
      outputSchema: {
        codeSnippetLength: z.number().describe("Length of the audited snippet"),
        hasIssues: z.boolean().describe("True if any anti-pattern matched"),
        issues: z
          .array(
            z.object({
              description: z.string(),
              lines: z.array(z.number()),
              replacements: z
                .array(
                  z.object({
                    from: z.string(),
                    line: z.number(),
                    note: z.string().optional(),
                    to: z.string(),
                  }),
                )
                .optional(),
              ...FINDING_FIELDS,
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
