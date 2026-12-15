import {
  COMPANION_TRANSFORMERS,
  FRAMEWORK_ALIASES,
  FRAMEWORK_PACKAGES,
  VALIDATOR_ALIASES,
} from "../constants";
import type {
  IntegrationKind,
  ISupportedIntegrations,
  SupportedFramework,
  SupportedValidator,
} from "../interfaces";
import { ownValue } from "../utils";

/**
 * Resolves a framework name or alias to a supported framework.
 *
 * @param {string} input - Framework name or alias, any case (e.g. "Next", "cloudflare").
 * @returns {SupportedFramework | undefined} The supported framework, or `undefined` if not supported.
 *
 * @example
 * ```typescript
 * import { resolveFramework } from "@wthek/mcp";
 *
 * resolveFramework("next"); // "nextjs"
 * resolveFramework("remix"); // undefined
 * ```
 */
export const resolveFramework = (
  input: string,
): SupportedFramework | undefined => {
  return ownValue(FRAMEWORK_ALIASES, input.trim().toLowerCase());
};

/**
 * Resolves a validator name or alias to a supported validator.
 *
 * @param {string} input - Validator name or alias, any case (e.g. "Zod", "type-box").
 * @returns {SupportedValidator | undefined} The supported validator, or `undefined` if not supported.
 *
 * @example
 * ```typescript
 * import { resolveValidator } from "@wthek/mcp";
 *
 * resolveValidator("type-box"); // "typebox"
 * resolveValidator("yup"); // undefined
 * ```
 */
export const resolveValidator = (
  input: string,
): SupportedValidator | undefined => {
  return ownValue(VALIDATOR_ALIASES, input.trim().toLowerCase());
};

/**
 * Collects the aliases that map to a given target, excluding the target itself.
 */
const aliasesFor = (
  aliases: Record<string, string>,
  target: string,
): string[] =>
  Object.keys(aliases).filter(
    (alias) => aliases[alias] === target && alias !== target,
  );

/**
 * Lists every framework and validator supported by `getFrameworkRecipe`,
 * with accepted aliases and the @wthek npm package each one uses.
 *
 * @param {IntegrationKind} [kind] - Only fill this list; the other one is returned empty. Both are filled when omitted.
 * @returns {ISupportedIntegrations} Supported frameworks and validators.
 *
 * @example
 * ```typescript
 * import { listSupportedIntegrations } from "@wthek/mcp";
 *
 * const { frameworks } = listSupportedIntegrations();
 * console.log(frameworks.map((f) => f.name));
 *
 * listSupportedIntegrations("validators").frameworks; // []
 * ```
 */
export const listSupportedIntegrations = (
  kind?: IntegrationKind,
): ISupportedIntegrations => ({
  frameworks:
    kind === "validators"
      ? []
      : (Object.keys(FRAMEWORK_PACKAGES) as SupportedFramework[]).map(
          (name) => ({
            aliases: aliasesFor(FRAMEWORK_ALIASES, name),
            name,
            package: FRAMEWORK_PACKAGES[name],
          }),
        ),
  validators:
    kind === "frameworks"
      ? []
      : (Object.keys(COMPANION_TRANSFORMERS) as SupportedValidator[]).map(
          (name) => ({
            aliases: aliasesFor(VALIDATOR_ALIASES, name),
            name,
            package: COMPANION_TRANSFORMERS[name],
          }),
        ),
});

/**
 * Formats the supported frameworks and validators as one sentence, for error messages.
 *
 * @returns {string} Supported options with aliases.
 *
 * @example
 * ```typescript
 * describeSupportedIntegrations();
 * // "Supported frameworks (aliases in brackets): express, ..., nextjs (next), ..."
 * ```
 */
export const describeSupportedIntegrations = (): string => {
  const { frameworks, validators } = listSupportedIntegrations();
  const frameworkList = frameworks
    .map((f) =>
      f.aliases.length ? `${f.name} (${f.aliases.join(", ")})` : f.name,
    )
    .join(", ");
  const validatorList = validators.map((v) => v.name).join(", ");
  return `Supported frameworks (aliases in brackets): ${frameworkList}. Supported validators: ${validatorList}, or omit the validator.`;
};
