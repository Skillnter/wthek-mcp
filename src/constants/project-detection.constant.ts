import type {
  IPackageSignal,
  SupportedFramework,
  SupportedValidator,
} from "../interfaces";

/**
 * Dependencies that reveal which framework a project uses, in priority order: when a
 * project has several, the first one found is the recommended recipe. Higher-level
 * frameworks come before the servers they run on (NestJS before Express), and MCP comes
 * last because the MCP SDK often sits next to a web framework.
 * @constant
 *
 * @example
 * ```typescript
 * import { FRAMEWORK_SIGNALS } from "@wthek/mcp";
 *
 * FRAMEWORK_SIGNALS.find((s) => s.packages.includes("@nestjs/core"))?.name; // "nestjs"
 * ```
 */
export const FRAMEWORK_SIGNALS: IPackageSignal<SupportedFramework>[] = [
  { name: "nestjs", packages: ["@nestjs/core"] },
  { name: "nextjs", packages: ["next"] },
  { name: "trpc", packages: ["@trpc/server"] },
  {
    name: "connect",
    packages: ["@connectrpc/connect", "@connectrpc/connect-node"],
  },
  {
    name: "graphql",
    packages: [
      "@apollo/server",
      "apollo-server",
      "apollo-server-express",
      "graphql-yoga",
      "graphql",
    ],
  },
  { name: "elysia", packages: ["elysia"] },
  { name: "hono", packages: ["hono"] },
  { name: "fastify", packages: ["fastify"] },
  { name: "koa", packages: ["koa"] },
  { name: "restify", packages: ["restify"] },
  { name: "express", packages: ["express"] },
  { name: "oak", packages: ["@oak/oak", "@oakserver/oak"] },
  { name: "workers", packages: ["wrangler", "@cloudflare/workers-types"] },
  { name: "mcp", packages: ["@modelcontextprotocol/sdk"] },
];

/**
 * Dependencies that reveal which validation library a project uses, in priority order.
 * @constant
 */
export const VALIDATOR_SIGNALS: IPackageSignal<SupportedValidator>[] = [
  { name: "zod", packages: ["zod"] },
  { name: "valibot", packages: ["valibot"] },
  { name: "typebox", packages: ["@sinclair/typebox", "typebox"] },
];

/**
 * Packages of the http-error-kit family reported as already installed.
 * Every `@wthek/` package also counts.
 * @constant
 */
export const ERROR_KIT_PACKAGES = [
  "http-error-kit",
  "http-response-status-code",
];
