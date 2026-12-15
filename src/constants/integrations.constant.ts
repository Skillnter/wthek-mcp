import type {
  IntegrationKind,
  SupportedFramework,
  SupportedValidator,
} from "../interfaces/framework-recipe.interface";

/**
 * Accepted framework names and aliases (lowercase), mapped to the supported framework.
 * @constant
 *
 * @example
 * ```typescript
 * import { FRAMEWORK_ALIASES } from "@wthek/mcp";
 *
 * FRAMEWORK_ALIASES["next"]; // "nextjs"
 * ```
 */
export const FRAMEWORK_ALIASES: Record<string, SupportedFramework> = {
  express: "express",
  fastify: "fastify",
  hono: "hono",
  koa: "koa",
  nestjs: "nestjs",
  nest: "nestjs",
  restify: "restify",
  nextjs: "nextjs",
  next: "nextjs",
  workers: "workers",
  cloudflare: "workers",
  elysia: "elysia",
  bun: "elysia",
  oak: "oak",
  deno: "oak",
  graphql: "graphql",
  apollo: "graphql",
  "graphql-yoga": "graphql-yoga",
  yoga: "graphql-yoga",
  trpc: "trpc",
  connect: "connect",
  connectrpc: "connect",
  grpc: "connect",
  mcp: "mcp",
  "mcp-server": "mcp",
  modelcontextprotocol: "mcp",
  "mcp-client": "mcp-client",
  "mcp-gateway": "mcp-client",
};

/**
 * The primary @wthek npm package used for each supported framework.
 * @constant
 *
 * @example
 * ```typescript
 * import { FRAMEWORK_PACKAGES } from "@wthek/mcp";
 *
 * FRAMEWORK_PACKAGES["hono"]; // "@wthek/hono-middleware"
 * ```
 */
export const FRAMEWORK_PACKAGES: Record<SupportedFramework, string> = {
  express: "@wthek/express-middleware",
  fastify: "@wthek/fastify-middleware",
  hono: "@wthek/hono-middleware",
  koa: "@wthek/koa-middleware",
  nestjs: "@wthek/nestjs-middleware",
  restify: "@wthek/restify-middleware",
  nextjs: "@wthek/next-error-handler",
  workers: "@wthek/workers-middleware",
  elysia: "@wthek/elysia-middleware",
  oak: "@wthek/oak-middleware",
  graphql: "@wthek/graphql-error-formatter",
  "graphql-yoga": "@wthek/graphql-error-formatter",
  trpc: "@wthek/trpc-transformer",
  connect: "@wthek/connect-interceptor",
  mcp: "@wthek/mcp-error-formatter",
  "mcp-client": "@wthek/mcp-error-formatter",
};

/**
 * Accepted validator names and aliases (lowercase), mapped to the supported validator.
 * @constant
 *
 * @example
 * ```typescript
 * import { VALIDATOR_ALIASES } from "@wthek/mcp";
 *
 * VALIDATOR_ALIASES["type-box"]; // "typebox"
 * ```
 */
export const VALIDATOR_ALIASES: Record<string, SupportedValidator> = {
  zod: "zod",
  typebox: "typebox",
  "type-box": "typebox",
  valibot: "valibot",
};

/**
 * Every supported framework, in display order. Used for tool input and output schemas.
 * @constant
 */
export const SUPPORTED_FRAMEWORKS = [
  "express",
  "fastify",
  "hono",
  "koa",
  "nestjs",
  "restify",
  "nextjs",
  "workers",
  "elysia",
  "oak",
  "graphql",
  "graphql-yoga",
  "trpc",
  "connect",
  "mcp",
  "mcp-client",
] as const satisfies readonly SupportedFramework[];

/**
 * Every supported validator. Used for tool input and output schemas.
 * @constant
 */
export const SUPPORTED_VALIDATORS = [
  "zod",
  "valibot",
  "typebox",
] as const satisfies readonly SupportedValidator[];

/**
 * Lists `list_supported_integrations` can be limited to.
 * @constant
 */
export const INTEGRATION_KINDS: readonly [
  IntegrationKind,
  ...IntegrationKind[],
] = ["frameworks", "validators"];
