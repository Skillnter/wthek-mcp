/**
 * Checks what MCP clients and directories see, through a real client connected in memory:
 * the tool list, schemas, annotations, structured output and the published tool set.
 */
import { readFileSync } from "fs";
import { join } from "path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";
import { createWthekMcpServer } from "../src";

interface IToolManifest {
  removed: { deprecatedIn: string; name: string; removedIn: string }[];
  tools: string[];
}

const readJson = <T>(...path: string[]): T =>
  JSON.parse(readFileSync(join(__dirname, ...path), "utf8")) as T;

const manifest = readJson<IToolManifest>("fixtures", "tool-manifest.json");
const packageJson = readJson<{ version: string }>("..", "package.json");
const serverJson = readJson<{ packages: { version: string }[]; version: string }>(
  "..",
  "server.json"
);

/** Valid arguments for every tool; a new tool must be added here. */
const SAMPLE_ARGUMENTS: Record<string, Record<string, unknown>> = {
  audit_error_handling: { code: 'res.status(500).json({ error: "x" });' },
  detect_project_setup: { packageJson: '{"dependencies":{"express":"5"}}' },
  get_framework_recipe: { framework: "express" },
  list_http_statuses: { statusClass: "4xx" },
  list_supported_integrations: {},
  lookup_http_status: { query: "404" },
  recommend_http_status: { situation: "email already registered" },
};

const MIN_DESCRIPTION_LENGTH = 100;
const TOOL_NAME = /^[a-z][a-z0-9_]{2,63}$/;
const WRITE_WORDS = /\b(writes?|creates?|updates?|deletes?|modif(y|ies)|sends?)\b/i;

describe("*** MCP tool contract ***", () => {
  let client: Client;
  let tools: Tool[];

  beforeAll(async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await createWthekMcpServer().connect(serverTransport);
    client = new Client({ name: "contract-test", version: "0.0.0" });
    await client.connect(clientTransport);
    ({ tools } = await client.listTools());
  });

  afterAll(async () => {
    await client.close();
  });

  it("should report the package version everywhere it is published", () => {
    expect(client.getServerVersion()).toEqual({ name: "wthek-mcp", version: packageJson.version });
    expect(serverJson.version).toBe(packageJson.version);
    for (const pkg of serverJson.packages) {
      expect(pkg.version).toBe(packageJson.version);
    }
  });

  it("should not remove a published tool without deprecating it first", () => {
    const names = tools.map((tool) => tool.name).sort();
    const missing = manifest.tools.filter((name) => names.indexOf(name) === -1);
    const unlisted = names.filter((name) => manifest.tools.indexOf(name) === -1);

    // A missing tool must be deprecated in an earlier release, then moved to "removed".
    expect({ missing }).toEqual({ missing: [] });
    // A new tool must be added to test/fixtures/tool-manifest.json.
    expect({ unlisted }).toEqual({ unlisted: [] });
    for (const removed of manifest.removed) {
      expect(names).not.toContain(removed.name);
      expect(removed.deprecatedIn).not.toBe(removed.removedIn);
    }
  });

  it("should give every tool a valid name, a title and a useful description", () => {
    for (const tool of tools) {
      expect(tool.name).toMatch(TOOL_NAME);
      expect(tool.title).toBeTruthy();
      expect({ tool: tool.name, longEnough: (tool.description ?? "").length >= MIN_DESCRIPTION_LENGTH }).toEqual({
        longEnough: true,
        tool: tool.name,
      });
    }
  });

  it("should declare every annotation, and explain what any write tool writes", () => {
    for (const tool of tools) {
      const annotations = tool.annotations ?? {};
      for (const hint of ["readOnlyHint", "destructiveHint", "idempotentHint", "openWorldHint"]) {
        expect({ tool: tool.name, hint, type: typeof (annotations as Record<string, unknown>)[hint] }).toEqual({
          hint,
          tool: tool.name,
          type: "boolean",
        });
      }
      if (!annotations.readOnlyHint) {
        expect(tool.description).toMatch(WRITE_WORDS);
      }
    }
  });

  it("should give every tool an input schema with described properties", () => {
    for (const tool of tools) {
      const properties = (tool.inputSchema.properties ?? {}) as Record<string, { description?: string }>;
      const names = Object.keys(properties);

      expect(tool.inputSchema.type).toBe("object");
      expect({ tool: tool.name, hasProperties: names.length > 0 }).toEqual({
        hasProperties: true,
        tool: tool.name,
      });
      for (const name of names) {
        expect({ tool: tool.name, property: name, described: Boolean(properties[name].description) }).toEqual({
          described: true,
          property: name,
          tool: tool.name,
        });
      }
    }
  });

  it("should give every tool an output schema", () => {
    for (const tool of tools) {
      expect(tool.outputSchema?.type).toBe("object");
      expect(Object.keys(tool.outputSchema?.properties ?? {}).length).toBeGreaterThan(0);
    }
  });

  it("should have sample arguments for every tool", () => {
    expect(Object.keys(SAMPLE_ARGUMENTS).sort()).toEqual(tools.map((tool) => tool.name).sort());
  });

  it("should return structured content that matches each output schema", async () => {
    for (const tool of tools) {
      // The client rejects structured content that does not match the output schema.
      const result = await client.callTool({ arguments: SAMPLE_ARGUMENTS[tool.name], name: tool.name });

      expect({ tool: tool.name, isError: result.isError ?? false }).toEqual({ isError: false, tool: tool.name });
      expect(result.structuredContent).toBeDefined();
      expect(JSON.parse((result.content as { text: string }[])[0].text)).toEqual(result.structuredContent);
    }
  });

  it("should reject missing required arguments with an error result", async () => {
    for (const tool of tools.filter((t) => (t.inputSchema.required ?? []).length > 0)) {
      const result = await client.callTool({ arguments: {}, name: tool.name });
      expect({ tool: tool.name, isError: result.isError }).toEqual({ isError: true, tool: tool.name });
    }
  });
});
