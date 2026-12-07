import {
  COMPANION_TRANSFORMERS,
  FRAMEWORK_ALIASES,
  VALIDATOR_ALIASES,
} from "../constants";
import type {
  IFrameworkRecipeResult,
  IRecipeTemplate,
  SupportedFramework,
  SupportedValidator,
} from "../interfaces";

/**
 * Resolves companion validation transformer package name for a given validator.
 */
const resolveCompanionPackage = (
  validator?: SupportedValidator,
): string | undefined => {
  return validator ? COMPANION_TRANSFORMERS[validator] : undefined;
};

/**
 * Resolves packages and middleware code for Express.
 */
const getExpressRecipe = (
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  if (validator === "zod") {
    return {
      code: [
        'import express from "express";',
        'import { KitExpressMiddleware } from "@wthek/express-middleware";',
        'import { KitZodExpressInterceptor } from "@wthek/zod-express-interceptor";',
        "",
        "const app = express();",
        "app.use(express.json());",
        "",
        "// 1. Define application routes before error middleware",
        'app.get("/api/example", (req, res) => {',
        '  res.json({ status: "ok" });',
        "});",
        "",
        "// 2. Intercept Zod validation errors and convert them to KitHttpErrors",
        "app.use(KitZodExpressInterceptor());",
        "",
        "// 3. Centralized error-handling middleware (must be registered last)",
        "app.use(KitExpressMiddleware({ handleUnknownErrors: true, log: true }));",
      ].join("\n"),
      packages: [
        "@wthek/express-middleware",
        "@wthek/zod-express-interceptor",
        "http-error-kit",
        "zod",
      ],
    };
  }

  const companionPkg = resolveCompanionPackage(validator);
  const packages = ["@wthek/express-middleware", "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }

  return {
    code: [
      'import express from "express";',
      'import { KitExpressMiddleware } from "@wthek/express-middleware";',
      "",
      "const app = express();",
      "app.use(express.json());",
      "",
      "// 1. Define application routes before error middleware",
      'app.get("/api/example", (req, res) => {',
      '  res.json({ status: "ok" });',
      "});",
      "",
      "// 2. Centralized error-handling middleware (must be registered last)",
      "app.use(KitExpressMiddleware({ handleUnknownErrors: true, log: true }));",
    ].join("\n"),
    packages,
  };
};

/**
 * Resolves packages and middleware code for Fastify.
 */
const getFastifyRecipe = (
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  const companionPkg = resolveCompanionPackage(validator);

  const packages = ["@wthek/fastify-middleware", "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }

  return {
    code: [
      'import Fastify from "fastify";',
      'import { KitFastifyMiddleware } from "@wthek/fastify-middleware";',
      "",
      "const app = Fastify();",
      "",
      "// Register @wthek centralized error handler on the Fastify instance",
      "KitFastifyMiddleware(app, { handleUnknownErrors: true, log: true });",
    ].join("\n"),
    packages,
  };
};

/**
 * Resolves packages and middleware code for Hono.
 */
const getHonoRecipe = (
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  const companionPkg = resolveCompanionPackage(validator);

  const packages = ["@wthek/hono-middleware", "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }

  return {
    code: [
      'import { Hono } from "hono";',
      'import { KitHonoMiddleware } from "@wthek/hono-middleware";',
      "",
      "const app = new Hono();",
      "",
      "// Register @wthek centralized error handler on the Hono instance",
      "KitHonoMiddleware(app, { handleUnknownErrors: true, log: true });",
    ].join("\n"),
    packages,
  };
};

/**
 * Resolves packages and middleware code for Koa.
 */
const getKoaRecipe = (
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  const companionPkg = resolveCompanionPackage(validator);

  const packages = ["@wthek/koa-middleware", "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }

  return {
    code: [
      'import Koa from "koa";',
      'import { KitKoaMiddleware } from "@wthek/koa-middleware";',
      "",
      "const app = new Koa();",
      "",
      "// Register middleware at top of pipeline (wraps downstream handlers)",
      "KitKoaMiddleware(app, { handleUnknownErrors: true, log: true });",
    ].join("\n"),
    packages,
  };
};

/**
 * Resolves packages and filter code for NestJS.
 */
const getNestJsRecipe = (
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  const companionPkg = resolveCompanionPackage(validator);

  const packages = ["@wthek/nestjs-middleware", "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }

  return {
    code: [
      'import { NestFactory } from "@nestjs/core";',
      'import { KitNestJsMiddleware } from "@wthek/nestjs-middleware";',
      'import { AppModule } from "./app.module";',
      "",
      "async function bootstrap() {",
      "  const app = await NestFactory.create(AppModule);",
      "",
      "  // Register global @wthek middleware (auto-detects Express/Fastify adapter)",
      "  KitNestJsMiddleware(app, { handleUnknownErrors: true, log: true });",
      "",
      "  await app.listen(process.env.PORT ?? 3000);",
      "}",
      "bootstrap();",
    ].join("\n"),
    packages,
  };
};

/**
 * Resolves packages and middleware code for Restify.
 */
const getRestifyRecipe = (
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  const companionPkg = resolveCompanionPackage(validator);

  const packages = ["@wthek/restify-middleware", "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }

  return {
    code: [
      'import restify from "restify";',
      'import { KitRestifyMiddleware } from "@wthek/restify-middleware";',
      "",
      "const server = restify.createServer();",
      "server.use(restify.plugins.bodyParser());",
      "",
      "// Register @wthek centralized error handler on the restifyError event",
      'server.on("restifyError", KitRestifyMiddleware({ handleUnknownErrors: true, log: true }));',
    ].join("\n"),
    packages,
  };
};

/**
 * Builds a single-package recipe with optional companion validation transformer.
 */
const buildSimpleRecipe = (
  primaryPkg: string,
  lines: string[],
  validator?: SupportedValidator,
): { code: string; packages: string[] } => {
  const companionPkg = resolveCompanionPackage(validator);
  const packages = [primaryPkg, "http-error-kit"];
  if (companionPkg) {
    packages.push(companionPkg);
  }
  return { code: lines.join("\n"), packages };
};

const DEFAULT_SETUP_STEPS = [
  "Copy and adapt the recipe code into your application entrypoint.",
  "Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
];

/**
 * Numbers the setup steps, starting with the install step.
 */
const buildInstructions = (
  packages: string[],
  steps: string[] = DEFAULT_SETUP_STEPS,
): string[] => [
  `1. Install dependencies: npm install ${packages.join(" ")}`,
  ...steps.map((step, index) => `${index + 2}. ${step}`),
];

const PHASE4_RECIPES: Partial<Record<SupportedFramework, IRecipeTemplate>> = {
  nextjs: {
    pkg: "@wthek/next-error-handler",
    lines: [
      'import { KitNextRouteHandler, KitNextServerAction } from "@wthek/next-error-handler";',
      'import { NotFoundError } from "http-error-kit";',
      "",
      "export const GET = KitNextRouteHandler(",
      "  async () => {",
      '    throw new NotFoundError("Resource not found");',
      "  },",
      "  { handleUnknownErrors: true, log: true }",
      ");",
    ],
  },
  workers: {
    pkg: "@wthek/workers-middleware",
    lines: [
      'import { KitWorkersMiddleware } from "@wthek/workers-middleware";',
      'import { NotFoundError } from "http-error-kit";',
      "",
      "export default {",
      "  fetch: KitWorkersMiddleware(",
      "    async () => {",
      '      throw new NotFoundError("Worker route not found");',
      "    },",
      "    { handleUnknownErrors: true, log: true }",
      "  ),",
      "};",
    ],
  },
  elysia: {
    pkg: "@wthek/elysia-middleware",
    lines: [
      'import { Elysia } from "elysia";',
      'import { KitElysiaMiddleware } from "@wthek/elysia-middleware";',
      "",
      "const app = new Elysia();",
      "KitElysiaMiddleware(app, { handleUnknownErrors: true, log: true });",
    ],
  },
  oak: {
    pkg: "@wthek/oak-middleware",
    lines: [
      'import { Application } from "jsr:@oak/oak";',
      'import { KitOakMiddleware } from "npm:@wthek/oak-middleware";',
      "",
      "const app = new Application();",
      "app.use(KitOakMiddleware({ handleUnknownErrors: true, log: true }));",
    ],
  },
  graphql: {
    pkg: "@wthek/graphql-error-formatter",
    lines: [
      'import { ApolloServer } from "@apollo/server";',
      'import { formatGraphQLError } from "@wthek/graphql-error-formatter";',
      "",
      "const server = new ApolloServer({",
      "  typeDefs,",
      "  resolvers,",
      "  formatError: (formattedError, error) =>",
      "    formatGraphQLError(formattedError, error, { maskUnknownErrors: true, log: true }),",
      "});",
    ],
  },
  trpc: {
    pkg: "@wthek/trpc-transformer",
    lines: [
      'import { TRPCError } from "@trpc/server";',
      'import { toTRPCErrorShape } from "@wthek/trpc-transformer";',
      "",
      "const shape = toTRPCErrorShape(error);",
      "if (shape) {",
      "  throw new TRPCError({ code: shape.code, message: shape.message, cause: error });",
      "}",
    ],
  },
  connect: {
    pkg: "@wthek/connect-interceptor",
    lines: [
      'import { KitConnectInterceptor } from "@wthek/connect-interceptor";',
      "",
      "const interceptors = [",
      "  KitConnectInterceptor({ handleUnknownErrors: true, log: true }),",
      "];",
    ],
  },
  mcp: {
    description:
      "Error handling for MCP server tools: thrown http-error-kit errors become MCP tool results with readable text and structured _meta.error metadata",
    pkg: "@wthek/mcp-error-formatter",
    steps: [
      "Wrap each tool handler in try/catch and return toMcpToolResult(err) from the catch.",
      "Throw named error classes (e.g. NotFoundError, BadRequestError) inside tool handlers.",
    ],
    lines: [
      'import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";',
      'import { toMcpToolResult } from "@wthek/mcp-error-formatter";',
      'import { NotFoundError } from "http-error-kit";',
      'import { z } from "zod";',
      "",
      'const server = new McpServer({ name: "my-server", version: "1.0.0" });',
      "",
      "server.registerTool(",
      '  "get_user",',
      '  { description: "Get a user by id", inputSchema: { id: z.string() } },',
      "  async ({ id }) => {",
      "    try {",
      "      const user = await db.users.find(id);",
      "      if (!user) throw new NotFoundError(`User ${id} not found`);",
      '      return { content: [{ type: "text", text: JSON.stringify(user) }] };',
      "    } catch (err) {",
      "      // isError result with _meta.error: category, retryable, recoveryHint",
      "      return toMcpToolResult(err);",
      "    }",
      "  },",
      ");",
    ],
  },
  "mcp-client": {
    description:
      "Turns failed MCP tool calls into HTTP errors for an API that calls an MCP server or agent. Not a web framework: use it together with your web framework's recipe, whose middleware sends the HTTP response",
    pkg: "@wthek/mcp-error-formatter",
    steps: [
      "Call get_framework_recipe for your web framework (e.g. express) and set up its middleware; it sends the HTTP response for errors thrown here.",
      "Wherever your API calls an MCP server or agent, throw fromMcpError(result) when the tool result has isError, and throw fromMcpError(err) in the catch.",
      "Optional: pass { exposeUpstreamMessage: true } to forward upstream 5xx messages, or passthroughStatuses to change which upstream statuses pass through unchanged.",
    ],
    lines: [
      'import { fromMcpError } from "@wthek/mcp-error-formatter";',
      "",
      "// Use inside any route that calls an MCP server or agent; your @wthek",
      "// middleware turns the thrown error into the HTTP response.",
      "export async function getUser(id: string) {",
      "  try {",
      '    const result = await mcpClient.callTool({ name: "get_user", arguments: { id } });',
      "    if (result.isError) {",
      "      // 400/404/409/410/422 pass through; other failures become 502/503/504",
      "      throw fromMcpError(result);",
      "    }",
      "    return result.structuredContent;",
      "  } catch (err) {",
      "    // Network failures, timeouts and protocol errors. Errors already",
      "    // converted above are returned unchanged.",
      "    throw fromMcpError(err);",
      "  }",
      "}",
    ],
  },
};

/**
 * Normalizes input framework name to a SupportedFramework.
 * Unknown names fall back to Express; use `resolveFramework` to detect them.
 */
const normalizeFramework = (input: string): SupportedFramework => {
  const lower = input.trim().toLowerCase();
  return FRAMEWORK_ALIASES[lower] ?? "express";
};

/**
 * Normalizes input validator name.
 */
const normalizeValidator = (input?: string): SupportedValidator | undefined => {
  if (!input) return undefined;
  return VALIDATOR_ALIASES[input.trim().toLowerCase()];
};

/**
 * Retrieves a verified, production-ready @wthek setup recipe for a specified framework and validator.
 * Eliminates agent hallucination by providing tested package names and copy-paste code.
 *
 * Unknown framework names fall back to Express and unknown validators are ignored.
 * Use `resolveFramework` and `resolveValidator` first to detect unsupported input.
 *
 * @param {string} framework - Web framework name or alias (see `listSupportedIntegrations`).
 * @param {string} [validator] - Validation library (zod, valibot, typebox).
 * @returns {IFrameworkRecipeResult} Complete recipe with exact code and packages.
 *
 * @example
 * ```typescript
 * import { getFrameworkRecipe } from "@wthek/mcp";
 *
 * const recipe = getFrameworkRecipe("express", "zod");
 * console.log(recipe.packages);
 * ```
 */
export const getFrameworkRecipe = (
  framework: string,
  validator?: string,
): IFrameworkRecipeResult => {
  const targetFramework = normalizeFramework(framework);
  const targetValidator = normalizeValidator(validator);

  let recipeData: { code: string; packages: string[] };

  const phase4 = PHASE4_RECIPES[targetFramework];
  if (phase4) {
    recipeData = buildSimpleRecipe(phase4.pkg, phase4.lines, targetValidator);
  } else {
    switch (targetFramework) {
      case "fastify":
        recipeData = getFastifyRecipe(targetValidator);
        break;
      case "hono":
        recipeData = getHonoRecipe(targetValidator);
        break;
      case "koa":
        recipeData = getKoaRecipe(targetValidator);
        break;
      case "nestjs":
        recipeData = getNestJsRecipe(targetValidator);
        break;
      case "restify":
        recipeData = getRestifyRecipe(targetValidator);
        break;
      default:
        recipeData = getExpressRecipe(targetValidator);
        break;
    }
  }

  const instructions = buildInstructions(recipeData.packages, phase4?.steps);
  const summary =
    phase4?.description ??
    `Production-ready @wthek error handling setup for ${targetFramework}`;

  return {
    code: recipeData.code,
    description: `${summary}${targetValidator ? ` with ${targetValidator}` : ""}.`,
    framework: targetFramework,
    instructions,
    packages: recipeData.packages,
    validator: targetValidator,
  };
};
