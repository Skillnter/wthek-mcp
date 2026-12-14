import { readFileSync } from "fs";
import { join } from "path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { createWthekMcpServer } from "../src";
import { startServer } from "../src/bin";
import { VERSION } from "../src/version";

// Tools are called through a real client, as an MCP host calls them, so the
// tests don't depend on the SDK's internals and run on every SDK version.
const connectClient = async (): Promise<Client> => {
  const client = new Client({ name: "test-host", version: "1.0.0" });
  const [serverSide, clientSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([
    createWthekMcpServer().connect(serverSide),
    client.connect(clientSide),
  ]);
  return client;
};

describe("*** Testing createWthekMcpServer and tools ***", () => {
  let client: Client;
  const call = (name: string, args: Record<string, unknown>): Promise<any> =>
    client.callTool({ name, arguments: args });

  beforeAll(async () => {
    client = await connectClient();
  });

  afterAll(async () => {
    await client.close();
  });

  it("should create an McpServer that lists every tool", async () => {
    const server = createWthekMcpServer();
    expect(server).toBeInstanceOf(McpServer);

    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "audit_error_handling",
      "check_error_response",
      "detect_project_setup",
      "get_framework_recipe",
      "list_http_statuses",
      "list_supported_integrations",
      "lookup_http_status",
      "recommend_http_status",
    ]);
  });

  it("should mark every tool as read-only, idempotent and offline with a title and output schema", async () => {
    const { tools } = await client.listTools();

    for (const tool of tools) {
      expect(tool.annotations).toEqual(
        expect.objectContaining({
          destructiveHint: false,
          idempotentHint: true,
          openWorldHint: false,
          readOnlyHint: true,
        }),
      );
      expect(tool.title).toBeTruthy();
      expect(tool.outputSchema).toBeDefined();
      expect(tool.description).toMatch(/Read-only|in memory only/);
    }
  });

  it("should report the package version", () => {
    const { version } = JSON.parse(
      readFileSync(join(__dirname, "..", "package.json"), "utf8"),
    );
    expect(client.getServerVersion()).toEqual({
      name: "wthek-mcp",
      version,
    });
  });

  it("should keep the generated version constant in sync with package.json", () => {
    // If this fails, run: node scripts/sync-version.mjs
    const { version } = JSON.parse(
      readFileSync(join(__dirname, "..", "package.json"), "utf8"),
    );
    expect(VERSION).toBe(version);
  });

  it("should return structured content matching the text result", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("lookup_http_status", args);
    const result = await handler({ query: "NotFoundError" });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.code).toBe(404);
    expect(JSON.parse(result.content[0].text)).toEqual(
      result.structuredContent,
    );
  });

  it("should explain unknown status queries instead of failing", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("lookup_http_status", args);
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
    const handler = (args: Record<string, unknown>) =>
      call("get_framework_recipe", args);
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
    const handler = (args: Record<string, unknown>) =>
      call("get_framework_recipe", args);
    const result = await handler({ framework: "Next", validator: "" });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.framework).toBe("nextjs");
    expect(result.structuredContent.validator).toBeUndefined();
  });

  it("should execute list_supported_integrations tool handler", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("list_supported_integrations", args);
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
    const handler = (args: Record<string, unknown>) =>
      call("lookup_http_status", args);
    const result = await handler({ query: "404" });

    expect(result.content).toBeDefined();
    expect(result.content[0].type).toBe("text");
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.code).toBe(404);
    expect(parsed.className).toBe("NotFoundError");
  });

  it("should execute get_framework_recipe tool handler", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("get_framework_recipe", args);
    const result = await handler({ framework: "express", validator: "zod" });

    expect(result.content).toBeDefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.framework).toBe("express");
    expect(parsed.validator).toBe("zod");
  });

  it("should execute audit_error_handling tool handler", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("audit_error_handling", args);
    const result = await handler({
      code: 'res.status(404).json({ error: "not found" });',
    });

    expect(result.content).toBeDefined();
    const parsed = JSON.parse(result.content[0].text);
    expect(parsed.issuesCount).toBeGreaterThan(0);
  });

  it("should execute list_http_statuses tool handler", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("list_http_statuses", args);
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
    const handler = (args: Record<string, unknown>) =>
      call("recommend_http_status", args);
    const result = await handler({ situation: "email already registered" });

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent.recommendations[0].code).toBe(409);
  });

  it("should execute detect_project_setup and explain invalid package.json", async () => {
    const handler = (args: Record<string, unknown>) =>
      call("detect_project_setup", args);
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
