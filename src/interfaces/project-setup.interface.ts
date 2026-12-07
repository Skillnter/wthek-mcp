import type {
  SupportedFramework,
  SupportedValidator,
} from "./framework-recipe.interface";

/**
 * Maps an npm package to the integration it indicates.
 * @interface
 */
export interface IPackageSignal<TName extends string> {
  name: TName;
  packages: string[];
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
}
