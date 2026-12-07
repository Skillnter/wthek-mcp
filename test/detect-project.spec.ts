import {
  ERROR_KIT_PACKAGES,
  FRAMEWORK_PACKAGES,
  FRAMEWORK_SIGNALS,
  VALIDATOR_SIGNALS,
  detectProjectSetup,
} from "../src";

const pkg = (
  dependencies: Record<string, string>,
  devDependencies: Record<string, string> = {},
): string => JSON.stringify({ dependencies, devDependencies, name: "app" });

describe("*** Testing detectProjectSetup ***", () => {
  it("should detect the framework and validator and list missing packages", () => {
    const result = detectProjectSetup(
      pkg({ express: "^5.0.0", zod: "^3.24.0" }),
    );

    expect(result.frameworks).toEqual([
      { detectedFrom: ["express"], name: "express" },
    ]);
    expect(result.validators).toEqual([{ detectedFrom: ["zod"], name: "zod" }]);
    expect(result.recommendedRecipe).toEqual({
      framework: "express",
      validator: "zod",
    });
    expect(result.missingPackages).toEqual([
      "@wthek/express-middleware",
      "@wthek/zod-express-interceptor",
      "http-error-kit",
    ]);
    expect(result.nextSteps[0]).toBe(
      'Call get_framework_recipe with framework "express" and validator "zod".',
    );
    expect(result.nextSteps[1]).toContain(
      "npm install @wthek/express-middleware",
    );
    expect(result.summary).toBe(
      "Detected express with zod. 3 recipe package(s) missing.",
    );
  });

  it("should read every dependency section and report installed packages", () => {
    const result = detectProjectSetup({
      dependencies: {
        "@wthek/fastify-middleware": "1",
        fastify: "5",
        "http-error-kit": "1",
      },
      devDependencies: { fastify: "5", "http-response-status-code": "1" },
      optionalDependencies: "not an object",
      peerDependencies: { "@sinclair/typebox": "0.34" },
    });

    expect(result.frameworks).toEqual([
      { detectedFrom: ["fastify"], name: "fastify" },
    ]);
    expect(result.validators[0].name).toBe("typebox");
    expect(result.installedPackages).toEqual([
      "@wthek/fastify-middleware",
      "http-error-kit",
      "http-response-status-code",
    ]);
  });

  it("should say when every recipe package is installed", () => {
    const result = detectProjectSetup(
      pkg({ "@wthek/hono-middleware": "1", hono: "4", "http-error-kit": "1" }),
    );

    expect(result.recommendedRecipe).toEqual({ framework: "hono" });
    expect(result.missingPackages).toEqual([]);
    expect(result.nextSteps[1]).toContain("All recipe packages are installed");
  });

  it("should prefer higher-level frameworks and mention the others and MCP", () => {
    const result = detectProjectSetup(
      pkg({
        "@modelcontextprotocol/sdk": "1",
        "@nestjs/core": "11",
        express: "5",
      }),
    );

    expect(result.frameworks.map((f) => f.name)).toEqual([
      "nestjs",
      "express",
      "mcp",
    ]);
    expect(result.recommendedRecipe?.framework).toBe("nestjs");
    expect(result.nextSteps[2]).toContain("Also found express");
    expect(result.nextSteps[3]).toContain('"mcp-client"');
  });

  it("should recommend the MCP recipe when the MCP SDK is the only framework", () => {
    const result = detectProjectSetup(
      pkg({ "@modelcontextprotocol/sdk": "1", zod: "3" }),
    );

    expect(result.recommendedRecipe).toEqual({
      framework: "mcp",
      validator: "zod",
    });
    expect(result.nextSteps).toHaveLength(3);
  });

  it("should guide the agent when no framework is found", () => {
    const result = detectProjectSetup(pkg({ lodash: "4" }));

    expect(result.frameworks).toEqual([]);
    expect(result.recommendedRecipe).toBeUndefined();
    expect(result.missingPackages).toEqual([]);
    expect(result.summary).toBe("No supported framework detected.");
    expect(result.nextSteps[0]).toContain("list_supported_integrations");
  });

  it("should reject input that is not a package.json object", () => {
    expect(() => detectProjectSetup("{ not json")).toThrow(
      "The text is not valid JSON.",
    );
    expect(() => detectProjectSetup("[]")).toThrow(
      "must be the contents of a package.json file",
    );
    expect(() => detectProjectSetup("null")).toThrow(
      "must be the contents of a package.json file",
    );
  });

  it("should only point at supported frameworks and validators", () => {
    for (const signal of FRAMEWORK_SIGNALS) {
      expect(FRAMEWORK_PACKAGES[signal.name]).toBeDefined();
    }
    expect(VALIDATOR_SIGNALS.map((s) => s.name).sort()).toEqual([
      "typebox",
      "valibot",
      "zod",
    ]);
    expect(ERROR_KIT_PACKAGES).toContain("http-error-kit");
  });
});
