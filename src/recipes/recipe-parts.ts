import type { SupportedValidator } from "../interfaces";

export interface IRecipe {
  /** Recipe summary, without a trailing period. */
  description?: string;
  /** Code lines of the recipe. */
  lines: string[];
  /** Packages to install, in install order. */
  packages: string[];
  /** Setup steps after the install step. */
  steps?: string[];
  /** Whether the validator is part of the recipe. */
  usesValidator: boolean;
}

export interface IValidatorParts {
  /** Import lines for the validator and its transformer. */
  imports: string[];
  /** Packages: the transformer, then the validation library. */
  packages: string[];
  /** The schema and the `parseCreateUser` helper. */
  schema: string[];
}

const PARSE_COMMENT =
  "// Invalid input becomes a 400 with the issues, sent by the error handler.";

/**
 * Schema and `parseCreateUser(data)` for each validator. The transformers
 * return `never`, so `parseCreateUser` is typed as the parsed value.
 */
export const VALIDATOR_PARTS: Record<SupportedValidator, IValidatorParts> = {
  zod: {
    imports: [
      'import { z } from "zod";',
      'import { KitZodTransformer } from "@wthek/zod-transformer";',
    ],
    packages: ["@wthek/zod-transformer", "zod"],
    schema: [
      "const CreateUser = z.object({",
      "  name: z.string().min(1),",
      "  age: z.number().int().min(18),",
      "});",
      "",
      PARSE_COMMENT,
      "function parseCreateUser(data: unknown) {",
      "  try {",
      "    return CreateUser.parse(data);",
      "  } catch (err) {",
      "    KitZodTransformer(err);",
      "  }",
      "}",
    ],
  },
  valibot: {
    imports: [
      'import * as v from "valibot";',
      'import { KitValibotTransformer } from "@wthek/valibot-transformer";',
    ],
    packages: ["@wthek/valibot-transformer", "valibot"],
    schema: [
      "const CreateUser = v.object({",
      "  name: v.pipe(v.string(), v.minLength(1)),",
      "  age: v.pipe(v.number(), v.integer(), v.minValue(18)),",
      "});",
      "",
      PARSE_COMMENT,
      "function parseCreateUser(data: unknown) {",
      "  try {",
      "    return v.parse(CreateUser, data);",
      "  } catch (err) {",
      "    KitValibotTransformer(err);",
      "  }",
      "}",
    ],
  },
  typebox: {
    imports: [
      'import { Type, type Static } from "typebox";',
      'import { Value } from "typebox/value";',
      'import { KitTypeBoxTransformer } from "@wthek/typebox-transformer";',
    ],
    packages: ["@wthek/typebox-transformer", "typebox"],
    schema: [
      "const CreateUser = Type.Object({",
      "  name: Type.String({ minLength: 1 }),",
      "  age: Type.Integer({ minimum: 18 }),",
      "});",
      "",
      PARSE_COMMENT,
      "function parseCreateUser(data: unknown): Static<typeof CreateUser> {",
      "  try {",
      "    // Assert reports every issue",
      "    Value.Assert(CreateUser, data);",
      "    return data;",
      "  } catch (err) {",
      "    KitTypeBoxTransformer(err);",
      "  }",
      "}",
    ],
  },
};

export const OPTIONS = "{ log: true, handleUnknownErrors: true }";

/**
 * Lays out a recipe: framework imports, validator imports, the remaining
 * imports, the schema (if any), then the body.
 */
export const compose = (
  head: string[],
  imports: string[],
  body: string[],
  parts?: IValidatorParts,
): string[] => [
  ...head,
  ...(parts?.imports ?? []),
  ...imports,
  "",
  ...(parts ? [...parts.schema, ""] : []),
  ...body,
];

export const withValidator = (
  base: string[],
  parts: IValidatorParts | undefined,
): string[] => [...base, "http-error-kit", ...(parts?.packages ?? [])];
