/**
 * Supported web frameworks for @wthek recipes.
 */
export type SupportedFramework =
  | "express"
  | "fastify"
  | "hono"
  | "koa"
  | "nestjs"
  | "restify"
  | "nextjs"
  | "workers"
  | "elysia"
  | "oak"
  | "graphql"
  | "graphql-yoga"
  | "trpc"
  | "connect"
  | "mcp"
  | "mcp-client";

/**
 * Supported schema validation libraries for @wthek companion transformers.
 */
export type SupportedValidator = "typebox" | "valibot" | "zod";

/**
 * Result structure returned when requesting a framework recipe.
 * @interface
 */
export interface IFrameworkRecipeResult {
  code: string;
  description: string;
  framework: SupportedFramework;
  instructions: string[];
  packages: string[];
  validator?: SupportedValidator;
}

/**
 * A framework supported by `get_framework_recipe`.
 * @interface
 */
export interface ISupportedFramework {
  aliases: string[];
  name: SupportedFramework;
  package: string;
}

/**
 * A validation library supported by `get_framework_recipe`.
 * @interface
 */
export interface ISupportedValidator {
  aliases: string[];
  name: SupportedValidator;
  package: string;
}

/**
 * Result returned by `list_supported_integrations`.
 * @interface
 */
export interface ISupportedIntegrations {
  frameworks: ISupportedFramework[];
  validators: ISupportedValidator[];
}

/**
 * Which list `list_supported_integrations` returns.
 */
export type IntegrationKind = "frameworks" | "validators";
