import {
  ERROR_KIT_PACKAGES,
  FRAMEWORK_SIGNALS,
  PACKAGE_WARNINGS,
  VALIDATOR_SIGNALS,
} from "../constants";
import type {
  IDetectedIntegration,
  IPackageSignal,
  IProjectSetupResult,
  IProjectWarning,
  SupportedFramework,
  SupportedValidator,
} from "../interfaces";
import { getFrameworkRecipe } from "./framework-recipe.tool";

const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
];
const MCP_SDK_PACKAGE = "@modelcontextprotocol/sdk";
const INVALID_PACKAGE_JSON =
  "packageJson must be the contents of a package.json file: one JSON object.";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Parses package.json text, or accepts an already parsed object.
 *
 * @throws {Error} If the input is not a JSON object.
 */
const parsePackageJson = (input: string | UnknownRecord): UnknownRecord => {
  let parsed: unknown = input;
  if (typeof input === "string") {
    try {
      parsed = JSON.parse(input);
    } catch {
      throw new Error(`${INVALID_PACKAGE_JSON} The text is not valid JSON.`);
    }
  }
  if (!isRecord(parsed)) {
    throw new Error(INVALID_PACKAGE_JSON);
  }
  return parsed;
};

/**
 * Collects the names of every dependency in the package.json.
 */
const readDependencyNames = (packageJson: UnknownRecord): string[] => {
  const names: string[] = [];
  for (const field of DEPENDENCY_FIELDS) {
    const section = packageJson[field];
    if (isRecord(section)) {
      names.push(...Object.keys(section));
    }
  }
  return names.filter((name, index) => names.indexOf(name) === index);
};

/**
 * Finds the integrations the dependencies reveal, in signal order. A package covered by
 * an integration found earlier (see `IPackageSignal.covers`) no longer reveals a later one.
 */
const detect = <TName extends string>(
  signals: IPackageSignal<TName>[],
  dependencies: string[],
): IDetectedIntegration<TName>[] => {
  const covered: string[] = [];
  const found: IDetectedIntegration<TName>[] = [];
  for (const signal of signals) {
    const detectedFrom = signal.packages.filter(
      (pkg) => dependencies.indexOf(pkg) !== -1 && covered.indexOf(pkg) === -1,
    );
    if (detectedFrom.length > 0) {
      found.push({ detectedFrom, name: signal.name });
      covered.push(...(signal.covers ?? []));
    }
  }
  return found;
};

const isErrorKitPackage = (name: string): boolean =>
  name.indexOf("@wthek/") === 0 || ERROR_KIT_PACKAGES.indexOf(name) !== -1;

/**
 * Builds the next steps for an agent, starting with the recipe call.
 */
const buildNextSteps = (
  frameworks: IDetectedIntegration<SupportedFramework>[],
  validator: SupportedValidator | undefined,
  missingPackages: string[],
  dependencies: string[],
  warnings: IProjectWarning[],
): string[] => [
  ...warnings.map((warning) => warning.message),
  ...buildRecipeSteps(frameworks, validator, missingPackages, dependencies),
];

/**
 * The recipe steps: which recipe to get and what to install.
 */
const buildRecipeSteps = (
  frameworks: IDetectedIntegration<SupportedFramework>[],
  validator: SupportedValidator | undefined,
  missingPackages: string[],
  dependencies: string[],
): string[] => {
  if (frameworks.length === 0) {
    return [
      "No supported framework was found in the dependencies. Call list_supported_integrations to see the supported names, then call get_framework_recipe with the framework this app uses.",
    ];
  }
  const [primary, ...others] = frameworks;
  const steps = [
    `Call get_framework_recipe with framework "${primary.name}"${validator ? ` and validator "${validator}"` : ""}.`,
    missingPackages.length > 0
      ? `Install the missing packages: npm install ${missingPackages.join(" ")}`
      : "All recipe packages are installed. Compare the existing error handling with the recipe code.",
  ];
  const otherWebFrameworks = others.filter((found) => found.name !== "mcp");
  if (otherWebFrameworks.length > 0) {
    steps.push(
      `Also found ${otherWebFrameworks.map((found) => found.name).join(", ")}. These may only support ${primary.name}; get a recipe for one only if the app uses it directly to handle requests.`,
    );
  }
  if (dependencies.indexOf(MCP_SDK_PACKAGE) !== -1) {
    steps.push(
      `${MCP_SDK_PACKAGE} found: use the "mcp" recipe for errors in this app's own MCP tools, and "mcp-client" if it calls other MCP servers or agents.`,
    );
  }
  return steps;
};

/**
 * Detects a project's framework, validation library and installed @wthek packages from
 * its package.json, and says which recipe to use and which packages are missing.
 *
 * @param {string | object} packageJson - The package.json text, or the parsed object.
 * @returns {IProjectSetupResult} What was found, the recommended recipe and the next steps.
 * @throws {Error} If the input is not a package.json object.
 *
 * @example
 * ```typescript
 * import { detectProjectSetup } from "@wthek/mcp";
 *
 * const setup = detectProjectSetup('{"dependencies":{"express":"^5.0.0","zod":"^3.24.0"}}');
 * setup.recommendedRecipe; // { framework: "express", validator: "zod" }
 * ```
 */
export const detectProjectSetup = (
  packageJson: string | UnknownRecord,
): IProjectSetupResult => {
  const dependencies = readDependencyNames(parsePackageJson(packageJson));
  const frameworks = detect(FRAMEWORK_SIGNALS, dependencies);
  const validators = detect(VALIDATOR_SIGNALS, dependencies);
  const installedPackages = dependencies.filter(isErrorKitPackage).sort();
  const warnings = PACKAGE_WARNINGS.filter(
    (warning) => dependencies.indexOf(warning.package) !== -1,
  );

  const primary = frameworks[0]?.name;
  const validator = validators[0]?.name;
  const missingPackages = primary
    ? getFrameworkRecipe(primary, validator).packages.filter(
        (pkg) => dependencies.indexOf(pkg) === -1,
      )
    : [];

  const result: IProjectSetupResult = {
    frameworks,
    installedPackages,
    missingPackages,
    nextSteps: buildNextSteps(
      frameworks,
      validator,
      missingPackages,
      dependencies,
      warnings,
    ),
    summary: primary
      ? `Detected ${primary}${validator ? ` with ${validator}` : ""}. ${missingPackages.length} recipe package(s) missing.`
      : "No supported framework detected.",
    validators,
    warnings,
  };
  if (primary) {
    result.recommendedRecipe = validator
      ? { framework: primary, validator }
      : { framework: primary };
  }
  return result;
};
