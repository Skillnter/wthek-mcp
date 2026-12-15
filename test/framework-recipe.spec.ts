import { getFrameworkRecipe } from "../src";
import type { SupportedFramework } from "../src";

const PRIMARY: Record<string, string> = {
  connect: "@wthek/connect-interceptor",
  elysia: "@wthek/elysia-middleware",
  express: "@wthek/express-middleware",
  fastify: "@wthek/fastify-middleware",
  graphql: "@wthek/graphql-error-formatter",
  "graphql-yoga": "@wthek/graphql-error-formatter",
  hono: "@wthek/hono-middleware",
  koa: "@wthek/koa-middleware",
  nestjs: "@wthek/nestjs-middleware",
  nextjs: "@wthek/next-error-handler",
  oak: "@wthek/oak-middleware",
  restify: "@wthek/restify-middleware",
  trpc: "@wthek/trpc-transformer",
  workers: "@wthek/workers-middleware",
};

const TRANSFORMERS = {
  typebox: ["@wthek/typebox-transformer", "KitTypeBoxTransformer", "typebox"],
  valibot: ["@wthek/valibot-transformer", "KitValibotTransformer", "valibot"],
  zod: ["@wthek/zod-transformer", "KitZodTransformer", "zod"],
} as const;

const HTTP_FRAMEWORKS = Object.keys(PRIMARY) as SupportedFramework[];

describe("*** Testing getFrameworkRecipe ***", () => {
  describe.each(HTTP_FRAMEWORKS)("%s", (framework) => {
    it("sets up the error handler and a route that throws a kit error", () => {
      const recipe = getFrameworkRecipe(framework);
      expect(recipe.framework).toBe(framework);
      expect(recipe.validator).toBeUndefined();
      expect(recipe.packages[0]).toBe(PRIMARY[framework]);
      expect(recipe.packages).toContain("http-error-kit");
      expect(recipe.code).toContain("throw new NotFoundError(");
      expect(recipe.code).not.toContain("parseCreateUser");
      expect(recipe.instructions[0]).toBe(
        `1. Install dependencies: npm install ${recipe.packages.join(" ")}`,
      );
    });

    it.each(Object.entries(TRANSFORMERS))(
      "wires %s validation errors into the transformer",
      (validator, [pkg, fn, library]) => {
        const recipe = getFrameworkRecipe(framework, validator);
        expect(recipe.validator).toBe(validator);
        expect(recipe.packages).toContain(library);
        expect(recipe.description).toContain(
          `with ${validator} validation errors as 400`,
        );
        if (framework === "express" && validator === "zod") {
          // Zod on Express goes through the dedicated interceptor.
          expect(recipe.packages).toContain("@wthek/zod-express-interceptor");
          expect(recipe.code).toContain("app.use(KitZodExpressInterceptor());");
          expect(recipe.code).toContain("CreateUser.parse(req.body)");
          return;
        }
        expect(recipe.packages).toContain(pkg);
        expect(recipe.code).toContain(`    ${fn}(err);`);
        // The helper is defined and used by a route.
        expect(recipe.code).toContain(
          "function parseCreateUser(data: unknown)",
        );
        expect(
          recipe.code.match(/\bparseCreateUser\b/g)?.length,
        ).toBeGreaterThan(1);
      },
    );
  });

  it.each([
    ["express", "app.use(KitExpressNotFoundHandler());"],
    ["fastify", "app.setNotFoundHandler(KitFastifyNotFoundHandler());"],
    ["hono", "app.notFound(KitHonoNotFoundHandler());"],
    ["koa", "app.use(KitKoaNotFoundHandler());"],
    ["restify", 'server.on("NotFound", KitRestifyNotFoundHandler());'],
    ["oak", "app.use(KitOakNotFoundHandler());"],
    ["workers", "return notFound(request);"],
    ["nextjs", "const notFound = KitNextNotFoundHandler();"],
  ])("answers unknown %s routes with the kit's 404", (framework, line) => {
    expect(getFrameworkRecipe(framework).code).toContain(line);
  });

  it("uses Apollo Server for graphql and points Yoga users at their recipe", () => {
    const recipe = getFrameworkRecipe("apollo", "zod");
    expect(recipe.framework).toBe("graphql");
    expect(recipe.code).toContain('from "@apollo/server"');
    expect(recipe.code).toContain("formatGraphQLError(formattedError, error");
    expect(recipe.instructions[1]).toContain("graphql-yoga recipe");
  });

  it("uses createYogaMaskError for GraphQL Yoga", () => {
    for (const name of ["graphql-yoga", "Yoga"]) {
      const recipe = getFrameworkRecipe(name, "valibot");
      expect(recipe.framework).toBe("graphql-yoga");
      expect(recipe.code).not.toContain("@apollo/server");
      expect(recipe.code).toContain(
        'import { createSchema, createYoga } from "graphql-yoga";',
      );
      expect(recipe.code).toContain(
        "maskedErrors: { maskError: createYogaMaskError({ log: true }) },",
      );
      expect(recipe.code).toContain("createServer(yoga).listen(4000);");
      expect(recipe.description).toContain("GraphQL Yoga");
      expect(recipe.instructions[1]).toContain("Node.js 22.15");
    }
  });

  it("uses createKitErrorFormatter with handleUnknownErrors for tRPC", () => {
    const recipe = getFrameworkRecipe("trpc", "zod");
    expect(recipe.code).toContain(
      "errorFormatter: createKitErrorFormatter({ handleUnknownErrors: true }),",
    );
    expect(recipe.code).toContain(".input(parseCreateUser)");
  });

  it("uses TypeBox 1.x and reports every issue", () => {
    const recipe = getFrameworkRecipe("fastify", "typebox");
    expect(recipe.code).toContain('from "typebox"');
    expect(recipe.code).toContain("Value.Assert(CreateUser, data);");
  });

  it("adds @koa/bodyparser only when a route reads the body", () => {
    expect(getFrameworkRecipe("koa").packages).not.toContain("@koa/bodyparser");
    expect(getFrameworkRecipe("koa", "zod").packages).toEqual([
      "@wthek/koa-middleware",
      "@koa/bodyparser",
      "http-error-kit",
      "@wthek/zod-transformer",
      "zod",
    ]);
  });

  it("serves Hono through its default export", () => {
    const recipe = getFrameworkRecipe("hono");
    expect(recipe.code).toContain("export default app;");
    expect(recipe.instructions[1]).toContain("@hono/node-server");
  });

  it("returns the MCP server recipe using toMcpToolResult", () => {
    for (const name of ["mcp", "MCP-Server", "modelcontextprotocol"]) {
      const recipe = getFrameworkRecipe(name);
      expect(recipe.framework).toBe("mcp");
      expect(recipe.packages).toEqual([
        "@wthek/mcp-error-formatter",
        "http-error-kit",
        "@modelcontextprotocol/sdk",
        "zod",
      ]);
      expect(recipe.code).toContain("return toMcpToolResult(err);");
      expect(recipe.description).toMatch(
        /^Error handling for MCP server tools/,
      );
      expect(recipe.instructions[1]).toContain("toMcpToolResult(err)");
    }
  });

  it("ignores the validator for MCP: the SDK validates tool input", () => {
    const recipe = getFrameworkRecipe("mcp", "valibot");
    expect(recipe.validator).toBeUndefined();
    expect(recipe.packages).not.toContain("@wthek/valibot-transformer");
    expect(recipe.instructions[2]).toContain("validated by the MCP SDK");
    expect(getFrameworkRecipe("mcp-client", "zod").validator).toBeUndefined();
  });

  it("returns the MCP client recipe using fromMcpError", () => {
    for (const name of ["mcp-client", "mcp-gateway"]) {
      const recipe = getFrameworkRecipe(name);
      expect(recipe.framework).toBe("mcp-client");
      expect(recipe.packages).toEqual([
        "@wthek/mcp-error-formatter",
        "http-error-kit",
      ]);
      expect(recipe.code).toContain("throw fromMcpError(result);");
      expect(recipe.code).toContain("throw fromMcpError(err);");
      expect(recipe.description).toContain("Not a web framework");
      expect(recipe.instructions).toHaveLength(5);
      expect(recipe.instructions[1]).toMatch(
        /^2\. Call get_framework_recipe for your web framework/,
      );
    }
  });

  it("uses the generic description and steps for web frameworks", () => {
    const recipe = getFrameworkRecipe("express", "zod");
    expect(recipe.description).toBe(
      "@wthek 2.x error handling for express: kit errors with their status, unknown errors masked as 500, unknown routes as 404, with zod validation errors as 400.",
    );
    expect(recipe.instructions).toEqual([
      "1. Install dependencies: npm install @wthek/express-middleware @wthek/zod-express-interceptor http-error-kit zod",
      "2. Copy the recipe into your application entrypoint and adapt the example routes.",
      "3. Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
      "4. Optional: call KitHttpErrorConfig.useProblemDetails() (from http-error-kit) once at startup to answer with RFC 9457 Problem Details.",
    ]);
  });

  it("falls back to Express for an unknown framework", () => {
    const fallback = getFrameworkRecipe("unknown-fw");
    expect(fallback.framework).toBe("express");
    expect(fallback.packages).toEqual([
      "@wthek/express-middleware",
      "http-error-kit",
    ]);
  });

  it("ignores an unknown validator", () => {
    const recipe = getFrameworkRecipe("express", "unknown-validator");
    expect(recipe.validator).toBeUndefined();
    expect(recipe.packages).toEqual([
      "@wthek/express-middleware",
      "http-error-kit",
    ]);
  });

  it.each(["__proto__", "constructor", "toString", "hasOwnProperty"])(
    "looks up only its own keys: %s",
    (name) => {
      expect(getFrameworkRecipe(name).framework).toBe("express");
      expect(getFrameworkRecipe("express", name).validator).toBeUndefined();
    },
  );
});
