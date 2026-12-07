import {
  INTEGRATION_KINDS,
  FRAMEWORK_ALIASES,
  COMPANION_TRANSFORMERS,
  FRAMEWORK_PACKAGES,
  VALIDATOR_ALIASES,
  getFrameworkRecipe,
  listSupportedIntegrations,
  resolveFramework,
  resolveValidator,
} from "../src";
import { SUPPORTED_FRAMEWORKS, SUPPORTED_VALIDATORS } from "../src/constants";

describe("*** Testing supported integrations ***", () => {
  it("should list every framework with its package and aliases", () => {
    const { frameworks } = listSupportedIntegrations();

    expect(frameworks.map((f) => f.name)).toEqual(
      Object.keys(FRAMEWORK_PACKAGES),
    );
    expect(frameworks.find((f) => f.name === "nextjs")).toEqual({
      aliases: ["next"],
      name: "nextjs",
      package: "@wthek/next-error-handler",
    });
    expect(frameworks.find((f) => f.name === "express")?.aliases).toEqual([]);
    expect(frameworks.find((f) => f.name === "connect")?.aliases).toEqual([
      "connectrpc",
      "grpc",
    ]);
  });

  it("should list only the requested kind", () => {
    const frameworksOnly = listSupportedIntegrations("frameworks");
    expect(frameworksOnly.frameworks).toEqual(
      listSupportedIntegrations().frameworks,
    );
    expect(frameworksOnly.validators).toEqual([]);

    const validatorsOnly = listSupportedIntegrations("validators");
    expect(validatorsOnly.frameworks).toEqual([]);
    expect(validatorsOnly.validators).toHaveLength(3);
    expect(INTEGRATION_KINDS).toEqual(["frameworks", "validators"]);
  });

  it("should list every validator with its package and aliases", () => {
    const { validators } = listSupportedIntegrations();

    expect(validators).toEqual([
      {
        aliases: ["type-box"],
        name: "typebox",
        package: "@wthek/typebox-transformer",
      },
      { aliases: [], name: "valibot", package: "@wthek/valibot-transformer" },
      { aliases: [], name: "zod", package: "@wthek/zod-transformer" },
    ]);
  });

  it("should match the package used by each framework recipe", () => {
    for (const { name, package: pkg } of listSupportedIntegrations()
      .frameworks) {
      expect(getFrameworkRecipe(name).packages[0]).toBe(pkg);
    }
  });

  it("should resolve framework names and aliases in any case", () => {
    expect(resolveFramework("Express")).toBe("express");
    expect(resolveFramework(" next ")).toBe("nextjs");
    expect(resolveFramework("CLOUDFLARE")).toBe("workers");
    expect(resolveFramework("remix")).toBeUndefined();
  });

  it("should resolve validator names and aliases in any case", () => {
    expect(resolveValidator("Zod")).toBe("zod");
    expect(resolveValidator("type-box")).toBe("typebox");
    expect(resolveValidator("yup")).toBeUndefined();
  });

  it("should export alias maps whose targets are all supported", () => {
    for (const target of Object.values(FRAMEWORK_ALIASES)) {
      expect(FRAMEWORK_PACKAGES[target]).toBeDefined();
    }
    expect(new Set(Object.values(VALIDATOR_ALIASES))).toEqual(
      new Set(["zod", "typebox", "valibot"]),
    );
  });

  it("should keep the schema name lists in sync with the package maps", () => {
    expect([...SUPPORTED_FRAMEWORKS].sort()).toEqual(
      Object.keys(FRAMEWORK_PACKAGES).sort(),
    );
    expect([...SUPPORTED_VALIDATORS].sort()).toEqual(
      Object.keys(COMPANION_TRANSFORMERS).sort(),
    );
  });
});
