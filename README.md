# Official @wthek Extension – MCP Server for HTTP Error Diagnostics & Framework Recipes

**Local Model Context Protocol (MCP) server providing AI coding agents with error diagnostics, HTTP standards, and verified framework recipes.**

A lightweight, production-grade MCP server built for AI coding agents ([Claude Desktop][claude-desktop], [Cursor][cursor], [Antigravity][antigravity], etc.). Empowers agents to audit source code for error anti-patterns, resolve exact RFC status codes and headers, and generate verified `@wthek` error-handling setups for Express, Fastify, Hono, Koa, NestJS, Restify, Next.js, Cloudflare Workers, Elysia (Bun), Oak (Deno), GraphQL (Apollo Server, GraphQL Yoga), tRPC, and ConnectRPC.

> 💡 **What the HEK?! AI agents hallucinating error-handling packages or writing manual `res.status(500).json()` calls?** `@wthek/mcp` runs locally alongside your AI editor over standard input/output (`stdio`), giving models deterministic tools to look up HTTP standards, generate copy-paste framework recipes, and audit source code before deploying to production.

[![wthek-mcp MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/Skillnter/wthek-mcp/badges/score.svg)](https://glama.ai/mcp/servers/Skillnter/wthek-mcp)
[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-io.github.Skillnter%2Fwthek--mcp-blue?logo=modelcontextprotocol)](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.Skillnter/wthek-mcp)
[![MCP Server](https://badge.mcpx.dev?type=server&features=tools)](https://modelcontextprotocol.io)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_MCP_Server-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=wthek-mcp&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22%40wthek%2Fmcp%22%5D%7D)
[![WTHek MCP on mcprush](https://mcprush.com/badge/wthek-mcp/score.svg)](https://mcprush.com/to/wthek-mcp?ref=himanshubansal)
---

![GitHub Workflow Status](https://img.shields.io/github/actions/workflow/status/skillnter/wthek-mcp/main.yml)
[![npm version](https://img.shields.io/npm/v/%40wthek%2Fmcp?color=brightgreen)](https://www.npmjs.com/package/%40wthek%2Fmcp)
[![GitHub license](https://img.shields.io/github/license/skillnter/wthek-mcp?color=brightgreen)](LICENSE)
![NPM Type Definitions](https://img.shields.io/npm/types/%40wthek%2Fmcp)
[![GitHub Issues](https://img.shields.io/github/issues/Skillnter/wthek-mcp)](https://github.com/Skillnter/wthek-mcp/issues)
[![Codacy Badge](https://app.codacy.com/project/badge/Coverage/42a23a5676cf4712b18a802493ab2bac)](https://app.codacy.com/gh/Skillnter/wthek-mcp/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_coverage)
[![Codacy Badge](https://app.codacy.com/project/badge/Grade/42a23a5676cf4712b18a802493ab2bac)](https://app.codacy.com/gh/Skillnter/wthek-mcp/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_grade)
[![Socket Badge](https://socket.dev/api/badge/npm/package/@wthek/mcp/)](https://socket.dev/npm/package/@wthek/mcp/overview/)
![npm](https://img.shields.io/npm/dy/%40wthek%2Fmcp)
![NPM Type Definitions](https://img.shields.io/npm/types/%40wthek%2Fmcp)
[![Bundle Size](https://img.shields.io/bundlejs/size/%40wthek%2Fmcp)](https://bundlejs.com/?q=%40wthek%2Fmcp)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![RFC 9110](https://img.shields.io/badge/RFC%209110-HTTP%20Semantics-6366f1)
![RFC 9457](https://img.shields.io/badge/RFC%209457-Problem%20Details-6366f1)
[![Docs](https://img.shields.io/badge/Docs-wthek.dev-0ea5e9)](https://skillnter.github.io/wthek-dev/)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-121013?logo=github&logoColor=white)](https://skillnter.github.io/wthek-mcp/)
[![Github Sponsors](https://img.shields.io/badge/GitHub%20Sponsors-30363D?&logo=GitHub-Sponsors&logoColor=EA4AAA)](https://github.com/sponsors/Skillnter)
[![Open Collective](https://img.shields.io/badge/Open%20Collective-3385FF?logo=open-collective&logoColor=white)](https://opencollective.com/skillnter)
[![Buy Me A Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-ffdd00?&logo=buy-me-a-coffee&logoColor=black)](https://www.buymeacoffee.com/skillnter)
[![Patreon](https://img.shields.io/badge/Patreon-F96854?logo=patreon&logoColor=white)](https://www.patreon.com/skillnter)
[![PayPal](https://img.shields.io/badge/PayPal-003087?logo=paypal&logoColor=fff)](https://www.paypal.me/skillnte)

---

## Features

- **Automated Anti-Pattern Auditing (`audit_error_handling`)** – Detects error responses written by hand, swallowed exceptions, empty `catch` blocks, thrown strings and objects, stack traces sent to clients, missing `headersSent` guards, generic `throw new Error()` in routes and unhandled MCP errors, with the line number of each finding and exact replacements for http-errors, Boom and NestJS exceptions. Comments and strings are ignored, each check looks at the block or function a finding is in, and it runs in linear time.
- **Error Response Checks (`check_error_response`)** – Paste an error response (status, headers, body) to find missing `WWW-Authenticate` / `Allow` / `Retry-After` headers, status mismatches, invalid RFC 9457 Problem Details and leaked stack traces or database errors, and learn whether clients should retry.
- **Status Recommendations (`recommend_http_status`)** – Describe what went wrong in plain words and get the right error status, with the reason it fits and when the commonly confused alternatives (401 vs 403, 400 vs 422, 409 vs 422, 429 vs 503, …) apply instead.
- **Bulk Status Listing (`list_http_statuses`)** – Lists every registered status code with its name, reason phrase and `http-error-kit` class, filterable by class (`4xx`, `5xx`, …).
- **RFC Standards & Header Lookup (`lookup_http_status`)** – Resolves exact RFC status code numbers, names, descriptions, standard headers (`WWW-Authenticate`, `Allow`, `Retry-After`), and import statements.
- **Project Detection (`detect_project_setup`)** – Reads a project's `package.json` and returns the framework, validator, the exact recipe to request and the packages still missing.
- **Integration Discovery (`list_supported_integrations`)** – Lists supported frameworks, validators, aliases and packages so agents never have to guess valid arguments.
- **Hallucination-Free Recipes (`get_framework_recipe`)** – Supplies agents with verified, copy-paste error handling recipes for Express, Fastify, Hono, Koa, NestJS, Restify, Next.js, Cloudflare Workers, Elysia (Bun), Oak (Deno), GraphQL (Apollo Server, GraphQL Yoga), tRPC, ConnectRPC, MCP servers and MCP clients paired with validation companion libraries (Zod, TypeBox, Valibot). Every framework and validator combination is type-checked in strict TypeScript and run against a real server before release.
- **Zero Configuration via npx** – Ready to run out of the box via `npx @wthek/mcp` in any MCP-compliant editor.
- **Standard Protocol Compliance** – Built on `@modelcontextprotocol/sdk` (1.21 or later) utilizing standard input/output (`stdio`) transport.
- **Standalone Programmatic Tools** – Tools can be consumed as an MCP server or imported directly as pure utility functions in custom Node.js agent pipelines.
- **100% Test Coverage & TypeScript-First** – Guaranteed reliability with strict typing, zero runtime exceptions, and full test coverage.

---

## Table of Contents

- [Quick Start: Configuring Your AI Agent](#quick-start-configuring-your-ai-agent)
  - [Claude Desktop](#claude-desktop-configuration)
  - [Cursor IDE](#cursor-configuration)
  - [Google Antigravity](#antigravity-configuration)
- [Available MCP Tools](#available-mcp-tools)
  - [1. `lookup_http_status`](#1-lookup_http_status)
  - [2. `get_framework_recipe`](#2-get_framework_recipe)
  - [3. `audit_error_handling`](#3-audit_error_handling)
  - [4. `list_supported_integrations`](#4-list_supported_integrations)
  - [5. `list_http_statuses`](#5-list_http_statuses)
  - [6. `recommend_http_status`](#6-recommend_http_status)
  - [7. `detect_project_setup`](#7-detect_project_setup)
  - [8. `check_error_response`](#8-check_error_response)
- [Programmatic Usage](#programmatic-usage)
  - [Starting the MCP Server in Code](#starting-the-mcp-server-in-code)
  - [Direct Tool Execution](#direct-tool-execution)
- [API Reference](#api-reference)
  - [API Overview](#api-overview)
  - [Exported Constants & Interfaces](#exported-constants--interfaces)
- [Architecture Diagram](#architecture-diagram)
- [Security Considerations](#security-considerations)
- [Explore More WTHek Extensions](#explore-more-wthek-extensions)
- [People](#people)
- [Donations](#donations)
- [License](#license)

---

## Quick Start: Configuring Your AI Agent

No installation is necessary. Configure your agent to launch `@wthek/mcp` via `npx`:

### Claude Desktop Configuration

Add to `claude_desktop_config.json`:

- **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "wthek": {
      "command": "npx",
      "args": ["@wthek/mcp"]
    }
  }
}
```

### Cursor Configuration

Add to your project's `.cursor/mcp.json` or global Cursor settings:

```json
{
  "mcpServers": {
    "wthek": {
      "command": "npx",
      "args": ["@wthek/mcp"]
    }
  }
}
```

### Antigravity Configuration

Add to your workspace or user MCP configuration file:

```json
{
  "mcpServers": {
    "wthek": {
      "command": "npx",
      "args": ["@wthek/mcp"]
    }
  }
}
```

---

## Available MCP Tools

Once connected, your AI coding agent has direct access to the following 8 tools. All of them are read-only, deterministic and run fully offline: they are marked with the MCP `readOnlyHint`, `idempotentHint` and `openWorldHint: false` annotations, and each declares an output schema so agents know the shape of the result in advance.

Invalid or unsupported input never produces a raw exception. The tool returns an error result (`isError: true`) whose message explains what went wrong and lists the valid options. Error results are built with [`@wthek/mcp-error-formatter`][wthek-formatter], so they also carry structured metadata in `_meta.error` that agents can read without parsing the text:

```json
{
  "isError": true,
  "content": [
    {
      "type": "text",
      "text": "Unsupported framework \"remix\". Supported frameworks: ..."
    }
  ],
  "_meta": {
    "error": {
      "category": "VALIDATION",
      "code": -32602,
      "status": 422,
      "retryable": false,
      "recoveryHint": "Call list_supported_integrations for valid names, then retry with one of them."
    }
  }
}
```

### 1. `lookup_http_status`

Provides RFC metadata, recommended headers, and exact `http-error-kit` class imports for any HTTP status code, status name or error class name.

**Input Arguments:**

- `query` (`string`, required): Status code number (e.g. `"404"`), name (e.g. `"NOT_FOUND"`, `"too many requests"`), `http-error-kit` class name for reverse lookup (e.g. `"NotFoundError"`, also the 1.x names such as `"RequestTooLongError"`), or a name used by http-errors, Boom or NestJS (e.g. `"payload too large"`). Matching is exact after normalising case and spacing.

**Unknown input:** returns an error result explaining why. Unregistered codes are classified by range, e.g. `"299"` → _"299 is not a registered HTTP status code. By its range it is a success (2xx) code…"_.

**Example Agent Output:**

```json
{
  "className": "NotFoundError",
  "code": 404,
  "description": "Not Found",
  "exampleSnippet": "import { NotFoundError } from \"http-error-kit\";\n\nthrow new NotFoundError(\"Not Found\");",
  "isClientError": true,
  "isServerError": false,
  "name": "NOT_FOUND",
  "recommendedHeaders": [],
  "rfcStandardUrl": "https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.5"
}
```

---

### 2. `get_framework_recipe`

Retrieves a verified, production-ready `@wthek` error handling recipe for a specific web framework and optional validator. The code is a complete example: the error handler, the handler for unknown routes where the framework has one, a route that throws a kit error and, with a validator, a route whose invalid input becomes a 400 through the validator's transformer. Every recipe is type-checked in strict TypeScript and run against a real server in the release checks.

**Input Arguments:**

- `framework` (`string`, required): `"express"`, `"fastify"`, `"hono"`, `"koa"`, `"nestjs"`, `"restify"`, `"nextjs"`, `"workers"`, `"elysia"`, `"oak"`, `"graphql"` (Apollo Server), `"graphql-yoga"`, `"trpc"`, `"connect"`, `"mcp"` or `"mcp-client"`. Case-insensitive; aliases such as `"next"`, `"nest"`, `"cloudflare"`, `"bun"`, `"deno"`, `"apollo"`, `"yoga"`, `"grpc"`, `"mcp-server"` and `"mcp-gateway"` are accepted.
  - **Protocol integrations:** `"mcp"` and `"mcp-client"` are not web frameworks; they cover MCP traffic.
    - `"mcp"`: errors thrown inside your own MCP server's tools become MCP tool results with `toMcpToolResult`.
    - `"mcp-client"`: an API that calls an MCP server or agent turns failed calls into HTTP errors with `fromMcpError` (user-fixable errors keep their status; upstream failures become 502, 503 or 504). Use it together with the recipe for that API's web framework, whose middleware sends the HTTP response; the recipe's steps say so.
- `validator` (`string`, optional): Schema validation library (`"zod"`, `"typebox"`, `"valibot"`). The MCP recipes ignore it: the MCP SDK validates tool input itself.

**Unsupported input:** an unknown framework or validator returns an error result listing the supported options. Nothing is substituted. Use `list_supported_integrations` to discover valid names first.

**Example Agent Output:**

```json
{
  "framework": "express",
  "validator": "zod",
  "description": "@wthek 2.x error handling for express: kit errors with their status, unknown errors masked as 500, unknown routes as 404, with zod validation errors as 400.",
  "packages": [
    "@wthek/express-middleware",
    "@wthek/zod-express-interceptor",
    "http-error-kit",
    "zod"
  ],
  "code": "import express from \"express\";\nimport { z } from \"zod\";\nimport { KitZodExpressInterceptor } from \"@wthek/zod-express-interceptor\";\nimport {\n  KitExpressMiddleware,\n  KitExpressNotFoundHandler,\n} from \"@wthek/express-middleware\";\nimport { NotFoundError } from \"http-error-kit\";\n\nconst CreateUser = z.object({\n  name: z.string().min(1),\n  age: z.number().int().min(18),\n});\n\nconst app = express();\napp.use(express.json());\n\napp.get(\"/users/:id\", (req) => {\n  throw new NotFoundError(`User ${req.params.id} not found`);\n});\n\napp.post(\"/users\", (req, res) => {\n  res.status(201).json(CreateUser.parse(req.body));\n});\n\n// After all routes: Zod errors, unknown routes, then every error\napp.use(KitZodExpressInterceptor());\napp.use(KitExpressNotFoundHandler());\napp.use(KitExpressMiddleware({ log: true, handleUnknownErrors: true }));\n\napp.listen(3000);",
  "instructions": [
    "1. Install dependencies: npm install @wthek/express-middleware @wthek/zod-express-interceptor http-error-kit zod",
    "2. Copy the recipe into your application entrypoint and adapt the example routes.",
    "3. Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
    "4. Optional: call KitHttpErrorConfig.useProblemDetails() (from http-error-kit) once at startup to answer with RFC 9457 Problem Details."
  ]
}
```

---

### 3. `audit_error_handling`

Audits source code snippets for common error-handling anti-patterns and suggests `@wthek` best practices.

> ℹ️ **About the Heuristic Audit:**
> `audit_error_handling` is a fast, pattern-based heuristic diagnostic check designed to catch common pitfalls (such as error responses written by hand, missing `res.headersSent` checks, swallowed or empty `catch` blocks, stack traces sent to clients and unhandled MCP errors). It is intentionally lightweight and non-intrusive—not a full AST-based static compiler or replacement for developer review or AI contextual reasoning. Comments and strings are ignored, each check looks at the block or function a finding is in, and the check runs in linear time.

**Input Arguments:**

- `code` (`string`, required): Source code snippet to audit, up to 300,000 characters.

**Rules:**

| Rule                            | Severity | Finds                                                                                                         |
| :------------------------------ | :------- | :------------------------------------------------------------------------------------------------------------ |
| `no-manual-status-json`         | high     | An error status (4xx/5xx literal, a name such as `NOT_FOUND`, or `err.statusCode`) set on an Express response |
| `no-manual-fastify-code-send`   | high     | The same on a Fastify reply                                                                                   |
| `require-headers-sent-check`    | high     | An Express error handler `(err, req, res, next)` that doesn't check `res.headersSent`                         |
| `no-stack-in-response`          | high     | An error's `stack` sent in a response (unless only in development)                                            |
| `require-mcp-is-error-check`    | high     | A function that uses a `callTool` result without checking `isError`                                           |
| `no-generic-error-throw`        | medium   | `new Error()`, `TypeError` and the like                                                                       |
| `no-throw-literal`              | medium   | A thrown string, number, plain object, `null` or `undefined`                                                  |
| `no-swallowed-errors`           | medium   | A `catch` block, `.catch()` or error handler that only logs, and errors created only to be logged             |
| `no-empty-catch`                | medium   | An empty `catch` block or `.catch(() => {})`, unless a comment inside says why                                |
| `no-manual-mcp-error-result`    | medium   | An MCP error result built by hand (`isError: true`)                                                           |
| `require-mcp-tool-error-result` | medium   | An MCP tool handler that throws without returning `toMcpToolResult`                                           |
| `use-from-mcp-error`            | medium   | A function that handles failed `callTool` results without `fromMcpError`                                      |
| `no-magic-status-codes`         | low      | A 4xx/5xx literal passed to `res.status()`, `res.sendStatus()` or `reply.code()`                              |
| `prefer-http-error-kit-classes` | low      | Errors from http-errors, Boom or NestJS, with exact replacements                                              |

Success statuses (`res.status(201)`) and statuses held in variables (`res.status(out.status)`) are not flagged.

**MCP checks:** besides web framework code, the audit flags MCP error results built by hand (`isError: true`), MCP tool handlers that throw without returning `toMcpToolResult`, `callTool` results used without an `isError` check, and failed calls handled by hand instead of with `fromMcpError`.

**Replacements for other libraries:** errors created with `http-errors` (`createError(404)`), Boom (`Boom.notFound()`) or NestJS (`new ForbiddenException()`, `new HttpException(msg, HttpStatus.CONFLICT)`) are reported under `prefer-http-error-kit-classes`, with an exact `replacements` list: `{ line, from, to, note? }`, e.g. `Boom.notFound(` → `new NotFoundError(`.

**Line numbers:** each issue lists the 1-based `lines` of the snippet where it was found. For something missing, such as a `headersSent` check, that is the line of the handler or call it is missing from.

**Example Agent Output:**

For this snippet:

```typescript
app.get("/users/:id", async (req, res) => {
  res.status(404).json({ error: "Not found" });
});
```

```json
{
  "codeSnippetLength": 95,
  "hasIssues": true,
  "issues": [
    {
      "description": "Error response written by hand: an error status set directly on the Express response.",
      "lines": [2],
      "rule": "no-manual-status-json",
      "severity": "high",
      "suggestion": "Throw structured http-error-kit classes (e.g. NotFoundError, BadRequestError) and delegate serialization to @wthek middleware."
    },
    {
      "description": "Raw numeric HTTP status code used instead of type-safe constants.",
      "lines": [2],
      "rule": "no-magic-status-codes",
      "severity": "low",
      "suggestion": "Import type-safe constants from http-response-status-code (e.g. NOT_FOUND, BAD_REQUEST, INTERNAL_SERVER_ERROR) instead of magic numbers."
    }
  ],
  "issuesCount": 2,
  "summary": "Found 2 error-handling anti-pattern(s). Review suggestions to adopt @wthek best practices."
}
```

---

### 4. `list_supported_integrations`

Lists every framework and validation library supported by `get_framework_recipe`, with accepted aliases and the `@wthek` package each one uses. Lets agents discover valid arguments instead of guessing.

**Input Arguments:**

- `kind` (`string`, optional): `"frameworks"` or `"validators"` to get only that list; the other comes back empty. Omit to list both.

**Example Agent Output (abbreviated):**

```json
{
  "frameworks": [
    {
      "name": "express",
      "aliases": [],
      "package": "@wthek/express-middleware"
    },
    {
      "name": "nextjs",
      "aliases": ["next"],
      "package": "@wthek/next-error-handler"
    },
    {
      "name": "workers",
      "aliases": ["cloudflare"],
      "package": "@wthek/workers-middleware"
    }
  ],
  "validators": [
    {
      "name": "typebox",
      "aliases": ["type-box"],
      "package": "@wthek/typebox-transformer"
    },
    {
      "name": "valibot",
      "aliases": [],
      "package": "@wthek/valibot-transformer"
    },
    { "name": "zod", "aliases": [], "package": "@wthek/zod-transformer" }
  ]
}
```

---

### 5. `list_http_statuses`

Lists registered HTTP status codes in bulk with their names, reason phrases and matching `http-error-kit` classes. Use `lookup_http_status` for the full details of one code.

**Input Arguments:**

- `statusClass` (`string`, optional): `"1xx"`, `"2xx"`, `"3xx"`, `"4xx"` or `"5xx"`. Omit to list every class.
- `withErrorClassOnly` (`boolean`, optional, default `false`): `true` lists only codes that have a named `http-error-kit` class.

**Example Agent Output (`{ "statusClass": "5xx", "withErrorClassOnly": true }`, abbreviated):**

```json
{
  "count": 11,
  "statuses": [
    {
      "code": 500,
      "name": "INTERNAL_SERVER_ERROR",
      "description": "Internal Server Error",
      "className": "InternalServerError"
    },
    {
      "code": 501,
      "name": "NOT_IMPLEMENTED",
      "description": "Not Implemented",
      "className": "NotImplementedError"
    }
  ]
}
```

---

### 6. `recommend_http_status`

Recommends the HTTP error status for a situation described in plain words. Returns up to 3 candidates, best first, each with the reason it fits and `insteadOf`: the statuses it is commonly confused with and when to use those instead.

> ℹ️ Matching is keyword-based, not language understanding. Read the reasons and pick the candidate that fits; ambiguous wording such as _"user not authorized"_ returns both 401 and 403 so the agent can decide.

**Input Arguments:**

- `situation` (`string`, required): What went wrong, e.g. `"email already registered"`.

**Example Agent Output (`"email already registered"`, abbreviated):**

```json
{
  "recommendations": [
    {
      "code": 409,
      "name": "CONFLICT",
      "description": "Conflict",
      "className": "ConflictError",
      "reason": "The request conflicts with the current state of the resource, such as a duplicate or a concurrent change.",
      "insteadOf": [
        {
          "code": 422,
          "reason": "Use 422 if the values themselves are invalid. A duplicate is valid input that clashes with existing data."
        },
        {
          "code": 412,
          "reason": "Use 412 if the client sent If-Match or If-Unmodified-Since and it no longer matches."
        }
      ],
      "matchedTerms": ["already", "already registered"],
      "recommendedHeaders": []
    }
  ],
  "summary": "Best match: 409 Conflict. Matching is keyword-based; check the reason and insteadOf notes before choosing."
}
```

**No match:** returns an empty list with a hint to rephrase or browse with `list_http_statuses`.

---

### 7. `detect_project_setup`

Detects a project's framework, validation library and installed `http-error-kit` / `@wthek` packages from its `package.json`, then says which recipe to request and what to install. When several frameworks are present, higher-level ones come first (e.g. NestJS before Express), and the MCP SDK is suggested last because it often sits next to a web framework. Dependencies the recipes do not support are listed in `warnings` and come first in `nextSteps`: `@oakserver/oak` is detected as Oak, but the recipe and `@wthek/oak-middleware` need Oak 17 from JSR (`@oak/oak`).

**Input Arguments:**

- `packageJson` (`string`, required): Full text of the project's `package.json`. Read in memory only; nothing is executed, stored or sent anywhere.

**Example Agent Output:**

```json
{
  "frameworks": [{ "name": "express", "detectedFrom": ["express"] }],
  "validators": [{ "name": "zod", "detectedFrom": ["zod"] }],
  "installedPackages": [],
  "recommendedRecipe": { "framework": "express", "validator": "zod" },
  "missingPackages": [
    "@wthek/express-middleware",
    "@wthek/zod-express-interceptor",
    "http-error-kit"
  ],
  "nextSteps": [
    "Call get_framework_recipe with framework \"express\" and validator \"zod\".",
    "Install the missing packages: npm install @wthek/express-middleware @wthek/zod-express-interceptor http-error-kit"
  ],
  "summary": "Detected express with zod. 3 recipe package(s) missing.",
  "warnings": []
}
```

**Invalid input:** text that is not a JSON object returns an error result with a recovery hint.

---

### 8. `check_error_response`

Checks an HTTP error response that an API returned, for the problems clients will hit:

| Rule                                                                   | Finds                                                                                                                             |
| :--------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `missing-required-header`                                              | `WWW-Authenticate` on 401, `Allow` on 405, `Proxy-Authenticate` on 407 (required by RFC 9110), `Retry-After` on 429/503 (advised) |
| `invalid-retry-after`                                                  | `Retry-After` that is neither seconds nor an HTTP date                                                                            |
| `status-mismatch`                                                      | `status`, `statusCode` or `code` in the body that differs from the response status                                                |
| `invalid-problem-details` / `problem-details-content-type`             | RFC 9457 members with the wrong type, or Problem Details not sent as `application/problem+json`                                   |
| `missing-content-type` / `invalid-json-body` / `content-type-mismatch` | A body that does not match its `Content-Type` (e.g. an HTML error page sent as JSON)                                              |
| `stack-trace-leak` / `internal-detail-leak`                            | Stack traces (Node.js, Java, Python, .NET, PHP, also inside JSON strings), database or network errors, server file paths          |
| `empty-error-body` / `not-an-error-status` / `unregistered-status`     | Error responses without a body, error bodies sent with a success status, unregistered codes                                       |

It also returns `retryable` and `retryAdvice`: whether a client may retry automatically and how (honour `Retry-After`, back off, refresh credentials, or fix the request first).

**Input Arguments:**

- `status` (`number`, required): The response status code.
- `headers` (`object`, optional): Response headers as name/value pairs; names are case-insensitive.
- `body` (`string`, optional): Raw response body text, unchanged.

**Example Agent Output (`429` with `{"message":"Slow down","statusCode":400}` and no `Retry-After`):**

```json
{
  "status": 429,
  "name": "TOO_MANY_REQUESTS",
  "className": "TooManyRequestsError",
  "isProblemDetails": false,
  "retryable": true,
  "retryAdvice": "Retry later with exponential backoff; the response gives no Retry-After.",
  "findingsCount": 2,
  "findings": [
    {
      "rule": "missing-required-header",
      "severity": "medium",
      "message": "429 responses should include the Retry-After header.",
      "suggestion": "Set Retry-After; with http-error-kit use error.setHeaders({ \"Retry-After\": \"...\" }), which @wthek middleware sends."
    },
    {
      "rule": "status-mismatch",
      "severity": "high",
      "message": "The body says statusCode 400 but the response status is 429.",
      "suggestion": "Send the same status in the response and the body; @wthek middleware sets both from the thrown error."
    }
  ],
  "summary": "429 Too Many Requests: Found 2 problem(s): 1 high, 1 medium, 0 low."
}
```

---

## Programmatic Usage

### Starting the MCP Server in Code

You can embed the server into custom Node.js agents, test suites, or orchestrators:

```typescript
import { createWthekMcpServer } from "@wthek/mcp";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

const server = createWthekMcpServer();
const transport = new StdioServerTransport();
await server.connect(transport);
```

### Direct Tool Execution

Consume the diagnostic helpers directly in your Node.js application without starting an MCP server:

```typescript
import { readFileSync } from "node:fs";
import {
  lookupHttpStatus,
  getFrameworkRecipe,
  auditErrorHandling,
  checkErrorResponse,
  detectProjectSetup,
  listHttpStatuses,
  recommendHttpStatus,
} from "@wthek/mcp";

// Look up status metadata
const statusInfo = lookupHttpStatus(401);
console.log(statusInfo.recommendedHeaders); // ["WWW-Authenticate"]

// Generate framework recipe
const recipe = getFrameworkRecipe("fastify", "zod");
console.log(recipe.packages); // ["@wthek/fastify-middleware", "http-error-kit", "@wthek/zod-transformer", "zod"]

// Audit source code
const report = auditErrorHandling(`
  app.get("/user", (req, res) => {
    res.status(500).json({ error: "Something broke" });
  });
`);
console.log(report.hasIssues); // true
console.log(report.issues[0].suggestion);

// Pick a status for a situation
const [best] = recommendHttpStatus("email already registered").recommendations;
console.log(best.code, best.className); // 409 "ConflictError"

// List every 4xx code that has an http-error-kit class
const { statuses } = listHttpStatuses({
  statusClass: "4xx",
  withErrorClassOnly: true,
});

// Check an error response from a running API
const check = checkErrorResponse({
  status: 401,
  headers: { "Content-Type": "application/json" },
  body: "{}",
});
console.log(check.findings[0].rule); // "missing-required-header"

// Detect the setup of a project
const setup = detectProjectSetup(readFileSync("package.json", "utf8"));
console.log(setup.recommendedRecipe); // { framework: "express", validator: "zod" }
```

---

## API Reference

### API Overview

| Export                                            | Kind     | Description                                                                                                             | Returns                                |
| :------------------------------------------------ | :------- | :---------------------------------------------------------------------------------------------------------------------- | :------------------------------------- |
| `createWthekMcpServer()`                          | Function | Creates and configures the `McpServer` instance                                                                         | `McpServer`                            |
| `lookupHttpStatus(query)`                         | Function | Looks up HTTP status code metadata, RFC links, and snippets                                                             | `IHttpStatusLookupResult`              |
| `getFrameworkRecipe(framework, validator?)`       | Function | Generates verified framework error-handling recipes                                                                     | `IFrameworkRecipeResult`               |
| `auditErrorHandling(code)`                        | Function | Scans code snippets for error anti-patterns                                                                             | `IAuditResult`                         |
| `listSupportedIntegrations(kind?)`                | Function | Lists supported frameworks and validators with aliases and packages; `kind` limits it to one list                       | `ISupportedIntegrations`               |
| `listHttpStatuses(options?)`                      | Function | Lists registered status codes, optionally by class or only those with an `http-error-kit` class                         | `IHttpStatusList`                      |
| `recommendHttpStatus(situation)`                  | Function | Recommends error statuses for a situation described in plain words                                                      | `IStatusRecommendationResult`          |
| `checkErrorResponse({ status, headers?, body? })` | Function | Checks an HTTP error response for header, body, Problem Details and leak problems, with retry advice                    | `IResponseCheckResult`                 |
| `findLibraryErrorReplacements(code)`              | Function | Finds http-errors, Boom and NestJS errors with exact http-error-kit replacements                                        | `IAuditReplacement[]`                  |
| `scanCode(code)`                                  | Function | Prepares code for `AUDIT_RULES`: comments and literals masked, brackets paired, lines and functions mapped              | `IScannedCode`                         |
| `detectProjectSetup(packageJson)`                 | Function | Detects framework, validator and missing packages from `package.json` text or object; throws if it is not a JSON object | `IProjectSetupResult`                  |
| `resolveFramework(name)`                          | Function | Resolves a framework name or alias; `undefined` if unsupported                                                          | `SupportedFramework \| undefined`      |
| `resolveValidator(name)`                          | Function | Resolves a validator name or alias; `undefined` if unsupported                                                          | `SupportedValidator \| undefined`      |
| `describeUnknownStatusQuery(query)`               | Function | Explains why a status query did not resolve, classifying unregistered codes by range                                    | `string`                               |
| `STATUS_CLASS_MAP`                                | Constant | Maps numeric status codes to `http-error-kit` 2.x class names (e.g. 413 `ContentTooLargeError`)                         | `Record<number, string>`               |
| `DEPRECATED_CLASS_NAMES`                          | Constant | The kit's 1.x class names mapped to their 2.x names; lookups accept both                                                | `Record<string, string>`               |
| `STATUS_HEADERS_MAP`                              | Constant | Maps status codes to recommended protocol headers                                                                       | `Record<number, string[]>`             |
| `AUDIT_RULES`                                     | Constant | Rule definitions; each `findLines(scanCode(code))` returns the lines where it matches                                   | `IAuditRuleDefinition[]`               |
| `INPUT_LIMITS`                                    | Constant | Longest input, in characters, each tool accepts                                                                         | `Record<string, number>`               |
| `COMPANION_TRANSFORMERS`                          | Constant | Validation companion package mapping dictionary                                                                         | `Record<string, string>`               |
| `FRAMEWORK_ALIASES`                               | Constant | Accepted framework names and aliases                                                                                    | `Record<string, SupportedFramework>`   |
| `FRAMEWORK_PACKAGES`                              | Constant | Primary `@wthek` package for each framework                                                                             | `Record<SupportedFramework, string>`   |
| `VALIDATOR_ALIASES`                               | Constant | Accepted validator names and aliases                                                                                    | `Record<string, SupportedValidator>`   |
| `STATUS_SCENARIOS`                                | Constant | Situations, keywords and confused alternatives used by `recommendHttpStatus`                                            | `IStatusScenario[]`                    |
| `INTEGRATION_KINDS`                               | Constant | Lists `listSupportedIntegrations` can be limited to                                                                     | `IntegrationKind[]`                    |
| `STATUS_CLASS_FILTERS`                            | Constant | Status classes accepted by `listHttpStatuses`                                                                           | `StatusClassFilter[]`                  |
| `FRAMEWORK_SIGNALS`                               | Constant | Dependencies that reveal each framework, in priority order                                                              | `IPackageSignal<SupportedFramework>[]` |
| `VALIDATOR_SIGNALS`                               | Constant | Dependencies that reveal each validator, in priority order                                                              | `IPackageSignal<SupportedValidator>[]` |
| `REQUIRED_RESPONSE_HEADERS`                       | Constant | Headers each error status needs, with RFC strength                                                                      | `Record<number, { header, severity }>` |
| `RETRYABLE_STATUSES`                              | Constant | Statuses a client may retry automatically                                                                               | `number[]`                             |
| `ERROR_LIBRARY_ALIASES`                           | Constant | Boom, NestJS and http-errors names whose class differs from the name                                                    | `Record<string, number>`               |
| `ERROR_LIBRARY_PATTERNS`                          | Constant | Patterns that find errors from other HTTP error libraries                                                               | `IErrorLibraryPattern[]`               |
| `ERROR_KIT_PACKAGES`                              | Constant | Packages reported as installed besides any `@wthek/*` package                                                           | `string[]`                             |

> `lookupHttpStatus` throws for input it cannot resolve, and `getFrameworkRecipe` falls back to Express for unknown frameworks; both are unchanged for compatibility. Use `describeUnknownStatusQuery`, `resolveFramework` and `resolveValidator` to detect unsupported input first, as the MCP tools do.

---

### Exported Constants & Interfaces

```typescript
import type {
  AuditSeverity,
  IAuditIssue,
  IAuditReplacement,
  IAuditResult,
  IAuditRuleDefinition,
  IDetectedIntegration,
  IErrorLibraryPattern,
  IFrameworkRecipeResult,
  IHttpStatusList,
  IHttpStatusLookupResult,
  IntegrationKind,
  IHttpStatusSummary,
  IListHttpStatusesOptions,
  IPackageSignal,
  IProjectSetupResult,
  IRecommendedRecipe,
  IResponseCheckInput,
  IResponseCheckResult,
  IResponseFinding,
  IScannedCode,
  IStatusAlternative,
  IStatusRecommendation,
  IStatusRecommendationResult,
  IStatusScenario,
  ISupportedFramework,
  ISupportedIntegrations,
  ISupportedValidator,
  StatusClassFilter,
  SupportedFramework,
  SupportedValidator,
} from "@wthek/mcp";

import {
  AUDIT_RULES,
  COMPANION_TRANSFORMERS,
  DEPRECATED_CLASS_NAMES,
  ERROR_KIT_PACKAGES,
  ERROR_LIBRARY_ALIASES,
  ERROR_LIBRARY_PATTERNS,
  FRAMEWORK_ALIASES,
  FRAMEWORK_PACKAGES,
  FRAMEWORK_SIGNALS,
  INPUT_LIMITS,
  INTEGRATION_KINDS,
  REQUIRED_RESPONSE_HEADERS,
  RETRYABLE_STATUSES,
  STATUS_CLASS_FILTERS,
  STATUS_CLASS_MAP,
  STATUS_HEADERS_MAP,
  STATUS_SCENARIOS,
  VALIDATOR_ALIASES,
  VALIDATOR_SIGNALS,
} from "@wthek/mcp";
```

---

## Architecture Diagram

[![wthek-mcp architecture: an AI agent calls 8 read-only tools over stdio, grouped as discover, choose a status, set up and review](https://mermaid.ink/img/pako:eNp9VG2PEzkM_ivWfAJdp6vdhdMJIXS7LehA4li1aD9A0ShN3E5oJokSp6UC_vs5mb5CdfOljWM_z2PH9vdKOoXVC6gWxm1kKwLBx_HMAn93n2fV3VsYOaXtEu6WaOnlPFy9ejIyIimEKxilEF3gP3eW9DKItabt01n1BV7W9asfsyqS0g6evJt--LeePIz46gfcM-qGWlzVnfQwxbDGUGD_goBC1c6aLZBzJjLQzPZSYpozvG9hrKN0HAGMcj08HhkQfHBfUVIJg903vmZHhcT2ZnffRKTkz71u2MvoyHfJexcIVaMtIXOSdjYenNGq3ySNWuciZkE3w_0hy4kkKMUznmlWE1C6rmOkpiXyzSW3g5wTD_zF5zb7OLdK_iLOJaXTnHgWejvM_4EPGAI_YCusMvzIZwyTLHaJ1CyC6HDjwqph6drj_3JMcK1xk0meDfcHRgeF83SO_5jxuZE0NUVFc1HFY66FbFGudl4Bo-cnuajiHrjvDk1xauvf5dRSinFq6MXuocbX0PewF3Illjj8Gp3N_fshy36zL8kA1sJoJciFQeniTseYx2UXdnyQ6R4wakqlrQpaTu8eI-3aBf4AaUSMPZh0dsEvr0AYwmA5an2KeLtDzCPMQ2hZE_-U-IKdW2TyZgRcVBba8nRh2CFTG9wGotXe43FiJnuNiwv5FchnDPl3GV_omwEW3D8bnBfUQ1gcwPvRA8Qy3bE0gDSaF8hR_eOhHi4FiZCTKBTP89rhfVJ7QTnrCBtNbU4CY2HJaPhNSGIJ3giJ3TnwzR64VPSYOMyd2haKP5nin2IdwENwc4MdjJGENkcGg2IFC23z8uPYgBS2INRaSzxZTNw6w0KmbSkUaOsTZZLXzPG6TBd3bDLUZ9F0TDMsndzv0r6YV7wL62KtuZ5dSfxpoakGUHXIJq3ylv6eaWcVx3Qs4wXkdaLSt1qJsKqlM_mZZvZnjhKJ3HRrJXtRSMiW5PkhcawFj2p3NHthPzl3YgguLVs-LoSJ-bwMhTzf_vwPGh4IzQ?type=png)](https://mermaid.live/edit#pako:eNp9VG2PEzkM_ivWfAJdp6vdhdMJIXS7LehA4li1aD9A0ShN3E5oJokSp6UC_vs5mb5CdfOljWM_z2PH9vdKOoXVC6gWxm1kKwLBx_HMAn93n2fV3VsYOaXtEu6WaOnlPFy9ejIyIimEKxilEF3gP3eW9DKItabt01n1BV7W9asfsyqS0g6evJt--LeePIz46gfcM-qGWlzVnfQwxbDGUGD_goBC1c6aLZBzJjLQzPZSYpozvG9hrKN0HAGMcj08HhkQfHBfUVIJg903vmZHhcT2ZnffRKTkz71u2MvoyHfJexcIVaMtIXOSdjYenNGq3ySNWuciZkE3w_0hy4kkKMUznmlWE1C6rmOkpiXyzSW3g5wTD_zF5zb7OLdK_iLOJaXTnHgWejvM_4EPGAI_YCusMvzIZwyTLHaJ1CyC6HDjwqph6drj_3JMcK1xk0meDfcHRgeF83SO_5jxuZE0NUVFc1HFY66FbFGudl4Bo-cnuajiHrjvDk1xauvf5dRSinFq6MXuocbX0PewF3Illjj8Gp3N_fshy36zL8kA1sJoJciFQeniTseYx2UXdnyQ6R4wakqlrQpaTu8eI-3aBf4AaUSMPZh0dsEvr0AYwmA5an2KeLtDzCPMQ2hZE_-U-IKdW2TyZgRcVBba8nRh2CFTG9wGotXe43FiJnuNiwv5FchnDPl3GV_omwEW3D8bnBfUQ1gcwPvRA8Qy3bE0gDSaF8hR_eOhHi4FiZCTKBTP89rhfVJ7QTnrCBtNbU4CY2HJaPhNSGIJ3giJ3TnwzR64VPSYOMyd2haKP5nin2IdwENwc4MdjJGENkcGg2IFC23z8uPYgBS2INRaSzxZTNw6w0KmbSkUaOsTZZLXzPG6TBd3bDLUZ9F0TDMsndzv0r6YV7wL62KtuZ5dSfxpoakGUHXIJq3ylv6eaWcVx3Qs4wXkdaLSt1qJsKqlM_mZZvZnjhKJ3HRrJXtRSMiW5PkhcawFj2p3NHthPzl3YgguLVs-LoSJ-bwMhTzf_vwPGh4IzQ)

---

## Security Considerations

1. **Sandboxed Code Execution**:
   `audit_error_handling` operates purely via static pattern matching on provided code strings, in linear time, `detect_project_setup` only parses the `package.json` text it is given, and `check_error_response` only inspects the response text it is given. Neither evaluates (`eval`), executes, or loads external code.
2. **Safe Transports**:
   `@wthek/mcp` connects via local standard input/output (`stdio`), ensuring tools run locally on the developer's machine without exposing network ports or listening sockets.
3. **Defensive Input Validation**:
   Status code lookups and recipe parameters are normalized to prevent prototype pollution or unhandled runtime exceptions. Every text input has a maximum length (`INPUT_LIMITS`, e.g. 300,000 characters of code), so one request can't tie up the server.

---

## Explore More WTHek Extensions

The WTHek ecosystem continues to grow with new extensions to simplify error handling across frameworks and AI pipelines. Stay updated with the latest tools that integrate seamlessly with `http-error-kit`:

**Check out the official list of extensions**: [Official Extensions List](https://github.com/Skillnter/http-error-kit/wiki/Official-Extensions-List)

- [`http-error-kit`][http-error-kit] – Core library offering structured, extensible HTTP error classes.
- [`http-response-status-code`][http-response-status-code] – Comprehensive HTTP status codes with descriptions.
- [`@wthek/mcp-error-formatter`][wthek-formatter] – Formats errors and tool results into standard MCP responses with `_meta` diagnostics.
- [`@wthek/express-middleware`][wthek-express] – Production-safe Express.js error middleware.
- [`@wthek/fastify-middleware`][wthek-fastify] – Fastify error-handling plugin.
- [`@wthek/hono-middleware`][wthek-hono] – Lightweight error handling middleware for Hono.
- [`@wthek/koa-middleware`][wthek-koa] – Robust error middleware for Koa.
- [`@wthek/nestjs-middleware`][wthek-nestjs] – NestJS global exception filter for `http-error-kit`.
- [`@wthek/restify-middleware`][wthek-restify] – Centralized error-handling for Restify.
- [`@wthek/next-error-handler`][wthek-next] – Next.js App Router & Server Actions error handler.
- [`@wthek/workers-middleware`][wthek-workers] – Cloudflare Workers & Web Fetch API error middleware.
- [`@wthek/elysia-middleware`][wthek-elysia] – Bun & Elysia.js error middleware.
- [`@wthek/oak-middleware`][wthek-oak] – Deno & Oak error middleware.
- [`@wthek/graphql-error-formatter`][wthek-graphql] – Apollo Server & GraphQL Yoga error formatter.
- [`@wthek/trpc-transformer`][wthek-trpc] – Bidirectional tRPC & `http-error-kit` error transformer.
- [`@wthek/connect-interceptor`][wthek-connect] – ConnectRPC & gRPC error interceptor.
- [`@wthek/zod-transformer`][wthek-zod] – Transform Zod errors into `http-error-kit` errors.
- [`@wthek/valibot-transformer`][wthek-valibot] – Transform Valibot validation errors into `http-error-kit` errors.
- [`@wthek/typebox-transformer`][wthek-typebox] – Transform TypeBox errors into `http-error-kit` errors.

---

## AI Agent Integration

When building with AI coding assistants (Claude Code, Cursor, GitHub Copilot, Antigravity, Devin), add the following directive to your project's `.cursorrules`, `.github/copilot-instructions.md`, or system prompt:

```markdown
### MCP Error Diagnostics & Recipe Rule

- Use `@wthek/mcp` to resolve verified HTTP error handling recipes and RFC status codes.
- In an existing project, call `detect_project_setup` with its `package.json` before choosing a recipe.
- When unsure which status to return, describe the situation to `recommend_http_status`; query `lookup_http_status` for standard headers and RFC class names.
- When scaffolding framework error middleware, retrieve copy-paste setups via `get_framework_recipe`.
- When an API returns a suspicious error response, check it with `check_error_response` (headers, Problem Details, leaks, retry advice).
- Audit route handlers with `audit_error_handling` to eliminate manual status mutations and generic unhandled exceptions.
```

---

## People

The original author of the project is [Himanshu Bansal][skillnter]

---

## Sponsorship & Support

`@wthek/mcp` is free and open source. If it saves you time, here is how you can support its development.

### For companies

- **Sponsor the project:** [GitHub Sponsors](https://github.com/sponsors/Skillnter). Company sponsors get their logo in this README.
- **Enterprise support:** available as part of the [Tidelift Subscription](https://tidelift.com/funding/github/npm/@wthek/mcp). Tidelift gives you commercial support and maintenance for the open-source dependencies you use, and pays the maintainers of the exact packages you depend on.

### For individuals

- [GitHub Sponsors](https://github.com/sponsors/Skillnter)
- [Buy Me A Coffee](https://www.buymeacoffee.com/skillnter)
- [PayPal](https://www.paypal.me/skillnte)
- [Patreon](https://www.patreon.com/skillnter)
- [Open Collective](https://opencollective.com/skillnter)

You can also use the following:

![BTC: bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf](https://img.shields.io/badge/BTC-bc1p22h4nsad5d8ketyhuvf0vyva6unttxwzzqvkty5r839as0mlclgs72d3mf-brightgreen)

![ETH: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/ETH-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

![BNB: 0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889](https://img.shields.io/badge/BNB-0x1D59a291391a3CE17C63D5dC50F258Dc0Ab62889-brightgreen)

---

## License

`@wthek/mcp` is open-sourced software licensed under the [MIT license](LICENSE) by [Himanshu Bansal][skillnter].

[skillnter]: https://github.com/Skillnter
[http-error-kit]: https://www.npmjs.com/package/http-error-kit
[http-response-status-code]: https://www.npmjs.com/package/http-response-status-code
[wthek-formatter]: https://www.npmjs.com/package/@wthek/mcp-error-formatter
[wthek-express]: https://www.npmjs.com/package/@wthek/express-middleware
[wthek-fastify]: https://www.npmjs.com/package/@wthek/fastify-middleware
[wthek-hono]: https://www.npmjs.com/package/@wthek/hono-middleware
[wthek-koa]: https://www.npmjs.com/package/@wthek/koa-middleware
[wthek-nestjs]: https://www.npmjs.com/package/@wthek/nestjs-middleware
[wthek-restify]: https://www.npmjs.com/package/@wthek/restify-middleware
[wthek-next]: https://www.npmjs.com/package/@wthek/next-error-handler
[wthek-workers]: https://www.npmjs.com/package/@wthek/workers-middleware
[wthek-elysia]: https://www.npmjs.com/package/@wthek/elysia-middleware
[wthek-oak]: https://www.npmjs.com/package/@wthek/oak-middleware
[wthek-graphql]: https://www.npmjs.com/package/@wthek/graphql-error-formatter
[wthek-trpc]: https://www.npmjs.com/package/@wthek/trpc-transformer
[wthek-connect]: https://www.npmjs.com/package/@wthek/connect-interceptor
[wthek-zod]: https://www.npmjs.com/package/@wthek/zod-transformer
[wthek-valibot]: https://www.npmjs.com/package/@wthek/valibot-transformer
[wthek-typebox]: https://www.npmjs.com/package/@wthek/typebox-transformer
[claude-desktop]: https://claude.ai/download
[cursor]: https://www.cursor.com/
[antigravity]: https://antigravity.google/
