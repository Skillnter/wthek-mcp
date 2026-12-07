import { readFileSync } from "fs";
import { join } from "path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createWthekMcpServer } from "../src";
import { startServer } from "../src/bin";
import { VERSION } from "../src/version";

describe("*** Testing createWthekMcpServer and tools ***", () => {
  it("should create and return an McpServer instance with registered tools", () => {
    const server = createWthekMcpServer();
    expect(server).toBeDefined();
    expect(typeof server.connect).toBe("function");

    const tools = (server as any)._registeredTools;
    expect(tools).toHaveProperty("lookup_http_status");
    expect(tools).toHaveProperty("get_framework_recipe");
    expect(tools).toHaveProperty("audit_error_handling");
    expect(tools).toHaveProperty("list_supported_integrations");
    expect(tools).toHaveProperty("list_http_statuses");
    expect(tools).toHaveProperty("recommend_http_status");
    expect(tools).toHaveProperty("detect_project_setup");
    expect(tools).toHaveProperty("check_error_response");
    expect(Object.keys(tools)).toHaveLength(8);
  });

  it("should mark every tool as read-only, idempotent and offline with a title and output schema", () => {
    const tools = (createWthekMcpServer() as any)._registeredTools;

    for (const name of Object.keys(tools)) {
      expect(tools[name].annotations).toEqual(
        expect.objectContaining({
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
          readOnlyHint: true,
        }),
      );
      expect(tools[name].title).toBeTruthy();
      expect(tools[name].outputSchema).toBeDefined();
      expect(tools[name].description).toMatch(/Read-only|in memory only/);
    }
  });

  it("should report the package version", () => {
    const { version } = JSON.parse(
      readFileSync(join(__dirname, "..", "package.json"), "utf8"),
    );
    const server = createWthekMcpServer() as any;
    expect(server.server._serverInfo.version).toBe(version);
  });

  it("should keep the generated version constant in sync with package.json", () => {
    // If this fails, run: node scripts/sync-version.mjs
    const { version } = JSON.parse(
      readFileSync(join(__dirname, "..", "package.json"), "utf8"),
    );
    expect(VERSION).toBe(version);
  });

  it("should return structured content matching the text result", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "lookup_http_status"
    ].handler;
    const result = await handler({ query: "NotFoundError" });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.code).toBe(404);
    expect(JSON.parse(result.content[0].text)).toEqual(
      result.structuredContent,
    );
  });

  it("should explain unknown status queries instead of failing", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "lookup_http_status"
    ].handler;

    const unregistered = await handler({ query: "299" });
    expect(unregistered.isError).toBe(true);
    expect(unregistered.content[0].text).toContain("success (2xx)");
    expect(unregistered.content[0].text).not.toContain("[HTTP");
    expect(unregistered._meta.error).toEqual(
      expect.objectContaining({
        category: "VALIDATION",
        code: -32602,
        retryable: false,
        status: 422,
      }),
    );
    expect(unregistered._meta.error.recoveryHint).toContain(
      "3-digit status code",
    );

    const unknown = await handler({ query: "teapot please" });
    expect(unknown.isError).toBe(true);
    expect(unknown.content[0].text).toContain("does not match");
  });

  it("should reject unsupported frameworks and validators with the valid options", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "get_framework_recipe"
    ].handler;

    const framework = await handler({ framework: "remix", validator: "" });
    expect(framework.isError).toBe(true);
    expect(framework.content[0].text).toContain(
      'Unsupported framework "remix"',
    );
    expect(framework.content[0].text).toContain("nextjs (next)");
    expect(framework._meta.error.category).toBe("VALIDATION");
    expect(framework._meta.error.recoveryHint).toContain(
      "list_supported_integrations",
    );

    const validator = await handler({
      framework: "express",
      validator: " yup ",
    });
    expect(validator.isError).toBe(true);
    expect(validator.content[0].text).toContain('Unsupported validator "yup"');
    expect(validator.content[0].text).toContain("zod");
  });

  it("should accept aliases and an empty validator", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "get_framework_recipe"
    ].handler;
    const result = await handler({ framework: "Next", validator: "" });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.framework).toBe("nextjs");
    expect(result.structuredContent.validator).toBeUndefined();
  });

  it("should execute list_supported_integrations tool handler", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "list_supported_integrations"
    ].handler;
    const result = await handler({});

    expect(result.structuredContent.frameworks.length).toBe(15);

    const validatorsOnly = await handler({ kind: "validators" });
    expect(validatorsOnly.structuredContent.frameworks).toEqual([]);
    expect(validatorsOnly.structuredContent.validators).toHaveLength(3);
    expect(result.structuredContent.validators.map((v: any) => v.name)).toEqual(
      ["typebox", "valibot", "zod"],
    );
  });

  it("should execute lookup_http_status tool handler", async () => {
    const server = createWthekMcpServer();
    const handler = (server as any)._registeredTools["lookup_http_status"]
      .handler;
    const result = await handler({ query: "404" });

    expect(result.content).toBeDefined();
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(404);
    expect(parsed.className).toBe("NotFoundError");
  });

  it("should execute get_framework_recipe tool handler", async () => {
    const server = createWthekMcpServer();
    const handler = (server as any)._registeredTools["get_framework_recipe"]
      .handler;
    const result = await handler({ framework: "express", validator: "zod" });

    expect(result.content).toBeDefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.framework).toBe("express");
    expect(parsed.validator).toBe("zod");
  });

  it("should execute audit_error_handling tool handler", async () => {
    const server = createWthekMcpServer();
    const handler = (server as any)._registeredTools["audit_error_handling"]
      .handler;
    const result = await handler({
      code: 'res.status(404).json({ error: "not found" });',
    });

    expect(result.content).toBeDefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.issuesCount).toBeGreaterThan(0);
  });

  it("should execute list_http_statuses tool handler", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "list_http_statuses"
    ].handler;
    const result = await handler({
      statusClass: "5xx",
      withErrorClassOnly: true,
    });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.statuses[0].className).toBe(
      "InternalServerError",
    );
    expect(result.structuredContent.count).toBe(
      result.structuredContent.statuses.length,
    );
  });

  it("should execute recommend_http_status tool handler", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "recommend_http_status"
    ].handler;
    const result = await handler({ situation: "email already registered" });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.recommendations[0].code).toBe(409);
  });

  it("should execute detect_project_setup and explain invalid package.json", async () => {
    const handler = (createWthekMcpServer() as any)._registeredTools[
      "detect_project_setup"
    ].handler;

    const result = await handler({
      packageJson: '{"dependencies":{"koa":"2"}}',
    });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.recommendedRecipe).toEqual({
      framework: "koa",
    });

    const invalid = await handler({ packageJson: "not json" });
    expect(invalid.isError).toBe(true);
    expect(invalid.content[0].text).toContain("not valid JSON");
    expect(invalid._meta.error.category).toBe("VALIDATION");
    expect(invalid._meta.error.recoveryHint).toContain("package.json");
  });

  it("should execute startServer and connect over transport", async () => {
    const connectSpy = jest
      .spyOn(McpServer.prototype, "connect")
      .mockImplementation(async () => Promise.resolve());

    await startServer();

    expect(connectSpy).toHaveBeenCalledTimes(1);
    connectSpy.mockRestore();
  });
});
