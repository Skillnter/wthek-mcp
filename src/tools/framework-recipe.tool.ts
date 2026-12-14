import { FRAMEWORK_ALIASES, VALIDATOR_ALIASES } from "../constants";
import type {
  IFrameworkRecipeResult,
  SupportedFramework,
  SupportedValidator,
} from "../interfaces";
import {
  EDGE_RECIPES,
  NODE_RECIPES,
  RPC_RECIPES,
  VALIDATOR_PARTS,
} from "../recipes";
import { ownValue } from "../utils";

const RECIPES = { ...NODE_RECIPES, ...EDGE_RECIPES, ...RPC_RECIPES };

const DEFAULT_STEPS = [
  "Copy the recipe into your application entrypoint and adapt the example routes.",
  "Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
];

const PROBLEM_DETAILS_STEP =
  "Optional: call KitHttpErrorConfig.useProblemDetails() (from http-error-kit) once at startup to answer with RFC 9457 Problem Details.";

/**
 * Numbers the setup steps, starting with the install step.
 */
const buildInstructions = (packages: string[], steps: string[]): string[] => [
  `1. Install dependencies: npm install ${packages.join(" ")}`,
  ...steps.map((step, index) => `${index + 2}. ${step}`),
];

/**
 * Normalizes input framework name to a SupportedFramework.
 * Unknown names fall back to Express; use `resolveFramework` to detect them.
 */
const normalizeFramework = (input: string): SupportedFramework =>
  ownValue(FRAMEWORK_ALIASES, input.trim().toLowerCase()) ?? "express";

/**
 * Normalizes input validator name.
 */
const normalizeValidator = (input?: string): SupportedValidator | undefined =>
  input ? ownValue(VALIDATOR_ALIASES, input.trim().toLowerCase()) : undefined;

/**
 * Retrieves a verified @wthek 2.x setup recipe for a framework and, optionally,
 * a validator. The code is a complete example: the error handler, the
 * handler for unknown routes where the framework has one, a route that throws
 * a kit error and, with a validator, a route whose invalid input becomes a
 * 400 through the validator's transformer. Every recipe is run in the e2e
 * suite.
 *
 * Unknown framework names fall back to Express and unknown validators are ignored.
 * Use `resolveFramework` and `resolveValidator` first to detect unsupported input.
 * The MCP recipes ignore the validator: the MCP SDK validates tool input itself.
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
  const requestedValidator = normalizeValidator(validator);
  const build = RECIPES[targetFramework];
  const recipe = build(
    requestedValidator ? VALIDATOR_PARTS[requestedValidator] : undefined,
    requestedValidator,
  );
  const targetValidator = recipe.usesValidator ? requestedValidator : undefined;

  const summary =
    recipe.description ??
    `@wthek 2.x error handling for ${targetFramework}: kit errors with their status, unknown errors masked as 500, unknown routes as 404`;

  return {
    code: recipe.lines.join("\n"),
    description: `${summary}${targetValidator ? `, with ${targetValidator} validation errors as 400` : ""}.`,
    framework: targetFramework,
    instructions: buildInstructions(recipe.packages, [
      ...(recipe.steps ?? DEFAULT_STEPS),
      PROBLEM_DETAILS_STEP,
    ]),
    packages: recipe.packages,
    validator: targetValidator,
  };
};
