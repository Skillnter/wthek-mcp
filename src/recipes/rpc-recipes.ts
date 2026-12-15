import type { SupportedFramework, SupportedValidator } from "../interfaces";
import {
  compose,
  type IRecipe,
  type IValidatorParts,
  OPTIONS,
  withValidator,
} from "./recipe-parts";

/**
 * Type definitions and resolvers shared by the Apollo Server and GraphQL Yoga recipes:
 * a query that throws a kit error and, with a validator, a mutation that validates its input.
 */
const graphqlSchema = (parts?: IValidatorParts): string[] => [
  "const typeDefs = `#graphql",
  "  type User {",
  "    name: String!",
  "    age: Int!",
  "  }",
  "  type Query {",
  "    user(id: ID!): User",
  "  }",
  ...(parts
    ? [
        "  type Mutation {",
        "    createUser(name: String!, age: Int!): User!",
        "  }",
      ]
    : []),
  "`;",
  "",
  "const resolvers = {",
  "  Query: {",
  "    user: (_: unknown, { id }: { id: string }) => {",
  "      throw new NotFoundError(`User ${id} not found`);",
  "    },",
  "  },",
  ...(parts
    ? [
        "  Mutation: {",
        "    createUser: (_: unknown, args: unknown) => parseCreateUser(args),",
        "  },",
      ]
    : []),
  "};",
];

const GRAPHQL_RESOLVER_STEP =
  "Throw named error classes (e.g. NotFoundError, BadRequestError) inside resolvers.";

/**
 * Recipes for GraphQL, tRPC, Connect RPC and MCP.
 */
export const RPC_RECIPES: Record<
  Extract<
    SupportedFramework,
    "graphql" | "graphql-yoga" | "trpc" | "connect" | "mcp" | "mcp-client"
  >,
  (parts?: IValidatorParts, validator?: SupportedValidator) => IRecipe
> = {
  graphql: (parts) => ({
    lines: compose(
      [
        'import { ApolloServer } from "@apollo/server";',
        'import { startStandaloneServer } from "@apollo/server/standalone";',
      ],
      [
        'import { formatGraphQLError } from "@wthek/graphql-error-formatter";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        ...graphqlSchema(parts),
        "",
        "const server = new ApolloServer({",
        "  typeDefs,",
        "  resolvers,",
        "  // Kit errors keep their code and message; other errors are masked",
        "  formatError: (formattedError, error) =>",
        "    formatGraphQLError(formattedError, error, { log: true }),",
        "});",
        "",
        "await startStandaloneServer(server, { listen: { port: 4000 } });",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/graphql-error-formatter"], parts),
    steps: [
      "For GraphQL Yoga, use the graphql-yoga recipe instead.",
      `${GRAPHQL_RESOLVER_STEP} Apollo Server 5 needs Node.js 20 or later, Apollo Server 6 Node.js 22.18 or later with graphql 17.`,
    ],
    usesValidator: true,
  }),

  "graphql-yoga": (parts) => ({
    description:
      "@wthek 2.x error handling for GraphQL Yoga: kit errors reach the client with their GraphQL code, status and message, other errors are masked",
    lines: compose(
      [
        'import { createServer } from "node:http";',
        'import { createSchema, createYoga } from "graphql-yoga";',
      ],
      [
        'import { createYogaMaskError } from "@wthek/graphql-error-formatter";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        ...graphqlSchema(parts),
        "",
        "const yoga = createYoga({",
        "  schema: createSchema({ typeDefs, resolvers }),",
        "  // Kit errors keep their code and message; other errors are masked",
        "  maskedErrors: { maskError: createYogaMaskError({ log: true }) },",
        "});",
        "",
        "createServer(yoga).listen(4000);",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/graphql-error-formatter"], parts),
    steps: [
      `${GRAPHQL_RESOLVER_STEP} GraphQL Yoga 6 needs Node.js 22.15 or later.`,
      "Optional: createYogaMaskError({ http: true }) lets a kit error thrown while building the context set the HTTP status and headers (e.g. 401 with WWW-Authenticate). Leave it off for field errors.",
    ],
    usesValidator: true,
  }),

  trpc: (parts) => ({
    lines: compose(
      [
        'import { initTRPC } from "@trpc/server";',
        'import { createHTTPServer } from "@trpc/server/adapters/standalone";',
      ],
      [
        'import { createKitErrorFormatter } from "@wthek/trpc-transformer";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const t = initTRPC.create({",
        "  // Kit errors get their HTTP status, tRPC code and message; other",
        "  // errors are masked as INTERNAL_SERVER_ERROR",
        "  errorFormatter: createKitErrorFormatter({ handleUnknownErrors: true }),",
        "});",
        "",
        "const appRouter = t.router({",
        "  user: t.procedure.input((id: unknown) => String(id)).query(({ input }) => {",
        "    throw new NotFoundError(`User ${input} not found`);",
        "  }),",
        ...(parts
          ? [
              "  createUser: t.procedure",
              "    .input(parseCreateUser)",
              "    .mutation(({ input }) => input),",
            ]
          : []),
        "});",
        "",
        "export type AppRouter = typeof appRouter;",
        "",
        "createHTTPServer({ router: appRouter }).listen(3000);",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/trpc-transformer"], parts),
    steps: [
      "On tRPC v10, pass trpcVersion: 10 to createKitErrorFormatter.",
      "Throw named error classes (e.g. NotFoundError, BadRequestError) inside procedures.",
    ],
    usesValidator: true,
  }),

  connect: (parts) => ({
    lines: compose(
      [
        'import { createServer } from "node:http";',
        'import { connectNodeAdapter } from "@connectrpc/connect-node";',
      ],
      [
        'import { KitConnectInterceptor } from "@wthek/connect-interceptor";',
        'import { NotFoundError } from "http-error-kit";',
        "// Generated by protoc-gen-es from your .proto file",
        'import { UserService } from "./gen/user_pb.js";',
      ],
      [
        "const handler = connectNodeAdapter({",
        "  routes: (router) =>",
        "    router.service(UserService, {",
        "      async getUser(req) {",
        "        throw new NotFoundError(`User ${req.id} not found`);",
        "      },",
        ...(parts
          ? [
              "      async createUser(req) {",
              "        const { name, age } = parseCreateUser({ name: req.name, age: req.age });",
              "        return { name, age };",
              "      },",
            ]
          : []),
        "    }),",
        "  // Kit errors get their Connect code; other errors become Internal",
        `  interceptors: [KitConnectInterceptor(${OPTIONS})],`,
        "});",
        "",
        "createServer(handler).listen(3000);",
      ],
      parts,
    ),
    packages: withValidator(
      ["@wthek/connect-interceptor", "@connectrpc/connect-node"],
      parts,
    ),
    steps: [
      "Replace UserService with a service generated from your .proto file (getUser takes { id }, createUser takes { name, age }).",
      "Throw named error classes (e.g. NotFoundError, BadRequestError) inside service methods.",
    ],
    usesValidator: true,
  }),

  mcp: () => ({
    description:
      "Error handling for MCP server tools: thrown http-error-kit errors become MCP tool results with readable text and structured _meta.error metadata",
    lines: [
      'import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";',
      'import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";',
      'import { z } from "zod";',
      'import { toMcpToolResult } from "@wthek/mcp-error-formatter";',
      'import { NotFoundError } from "http-error-kit";',
      "",
      'const server = new McpServer({ name: "my-server", version: "1.0.0" });',
      "",
      "server.registerTool(",
      '  "get_user",',
      '  { description: "Get a user by id", inputSchema: { id: z.string() } },',
      "  async ({ id }) => {",
      "    try {",
      "      throw new NotFoundError(`User ${id} not found`);",
      "    } catch (err) {",
      "      // isError result with _meta.error: category, retryable, recoveryHint.",
      "      // Messages of errors that are not kit errors are masked.",
      "      return toMcpToolResult(err);",
      "    }",
      "  },",
      ");",
      "",
      "await server.connect(new StdioServerTransport());",
    ],
    packages: [
      "@wthek/mcp-error-formatter",
      "http-error-kit",
      "@modelcontextprotocol/sdk",
      "zod",
    ],
    steps: [
      "Wrap each tool handler in try/catch and return toMcpToolResult(err) from the catch.",
      "Tool input is validated by the MCP SDK from inputSchema, so no validation transformer is needed.",
    ],
    usesValidator: false,
  }),

  "mcp-client": () => ({
    description:
      "Turns failed MCP tool calls into HTTP errors for an API that calls an MCP server or agent. Not a web framework: use it together with your web framework's recipe, whose middleware sends the HTTP response",
    lines: [
      'import type { Client } from "@modelcontextprotocol/sdk/client/index.js";',
      'import { fromMcpError } from "@wthek/mcp-error-formatter";',
      "",
      "// Use inside any route that calls an MCP server or agent; your @wthek",
      "// middleware turns the thrown error into the HTTP response.",
      "export async function getUser(mcpClient: Client, id: string) {",
      "  try {",
      '    const result = await mcpClient.callTool({ name: "get_user", arguments: { id } });',
      "    if (result.isError) {",
      "      // 400/404/409/410/422 pass through; other failures become 502/503/504",
      "      throw fromMcpError(result);",
      "    }",
      "    return result.structuredContent;",
      "  } catch (err) {",
      "    // Network failures, timeouts and protocol errors. Errors already",
      "    // converted above are returned unchanged.",
      "    throw fromMcpError(err);",
      "  }",
      "}",
    ],
    packages: ["@wthek/mcp-error-formatter", "http-error-kit"],
    steps: [
      "Call get_framework_recipe for your web framework (e.g. express) and set up its middleware; it sends the HTTP response for errors thrown here.",
      "Wherever your API calls an MCP server or agent, throw fromMcpError(result) when the tool result has isError, and throw fromMcpError(err) in the catch.",
      "Optional: pass { exposeUpstreamMessage: true } to forward upstream 5xx messages, or passthroughStatuses to change which upstream statuses pass through unchanged.",
    ],
    usesValidator: false,
  }),
};
