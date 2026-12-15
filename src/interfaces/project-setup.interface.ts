import type {
  SupportedFramework,
  SupportedValidator,
} from "./framework-recipe.interface";

/**
 * Maps an npm package to the integration it indicates.
 * @interface
 */
export interface IPackageSignal<TName extends string> {
  /**
   * Packages this integration accounts for: once it is found, they no longer reveal a
   * later one (graphql-yoga brings graphql, which alone would mean the graphql recipe).
   */
  covers?: string[];
  name: TName;
  packages: string[];
}

/**
 * A dependency the recipes do not support, found next to a supported framework.
 * @interface
 */
export interface IProjectWarning {
  /** The framework whose recipe does not work with it. */
  framework: SupportedFramework;
  message: string;
  package: string;
}

/**
 * A framework or validator found in a project's dependencies.
 * @interface
 */
export interface IDetectedIntegration<TName extends string> {
  /** Dependencies that revealed it. */
  detectedFrom: string[];
  name: TName;
}

/**
 * The recipe arguments to pass to `get_framework_recipe`.
 * @interface
 */
export interface IRecommendedRecipe {
  framework: SupportedFramework;
  validator?: SupportedValidator;
}

/**
 * Result returned by `detect_project_setup`.
 * @interface
 */
export interface IProjectSetupResult {
  frameworks: IDetectedIntegration<SupportedFramework>[];
  installedPackages: string[];
  missingPackages: string[];
  nextSteps: string[];
  recommendedRecipe?: IRecommendedRecipe;
  summary: string;
  validators: IDetectedIntegration<SupportedValidator>[];
  /** Dependencies the recipes do not support, with what to do instead. */
  warnings: IProjectWarning[];
}
