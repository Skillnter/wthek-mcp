import { auditErrorHandling, getFrameworkRecipe } from "../src";

/** Rule ids found in a snippet, with their lines. */
const findings = (code: string): Record<string, number[]> =>
  Object.fromEntries(
    auditErrorHandling(code).issues.map((issue) => [issue.rule, issue.lines]),
  );

const FRAMEWORKS = [
  "express",
  "fastify",
  "hono",
  "koa",
  "nestjs",
  "restify",
  "nextjs",
  "workers",
  "elysia",
  "oak",
  "graphql",
  "trpc",
  "connect",
  "mcp",
  "mcp-client",
];

describe("*** Testing the audit rules ***", () => {
  describe("no false positives", () => {
    it.each(FRAMEWORKS)("finds nothing in the %s recipes", (framework) => {
      for (const validator of [undefined, "zod", "valibot", "typebox"]) {
        const { code } = getFrameworkRecipe(framework, validator);
        expect(findings(code)).toEqual({});
      }
    });

    it("does not flag success responses or statuses from variables", () => {
      const code = [
        'app.post("/users", (req, res) => {',
        "  res.status(201).json(user);",
        "  res.status(HttpStatus.CREATED).json(user);",
        "  res.status(StatusCodes.OK).send(user);",
        "  res.sendStatus(204);",
        "  res.status(out.status).json(out.body);",
        "  reply.code(201).send(user);",
        "  reply.status(NO_CONTENT).send();",
        "});",
      ].join("\n");
      expect(findings(code)).toEqual({});
    });

    it("does not flag the kit's documented error handler with a headersSent check", () => {
      const code = `
        app.use((err, req, res, next) => {
          if (res.headersSent) return next(err);
          const out = serializeKitError(err, { handleUnknownErrors: true });
          res
            .status(out.status)
            .set(out.headers)
            .type(out.contentType)
            .send(JSON.stringify(out.body));
        });
      `;
      expect(findings(code)).toEqual({});
    });

    it("ignores comments and strings", () => {
      const code = [
        '// res.status(500).json({ error: "x" });',
        "/* throw new Error('x'); catch (e) {} */",
        'const help = "throw new Error(\\"x\\") or res.status(404)";',
        "const doc = `isError: true, reply.code(500)`;",
        "const re = /throw 'x'/;",
      ].join("\n");
      expect(findings(code)).toEqual({});
    });
  });

  describe("error statuses", () => {
    it("flags error statuses given as literals, names or the caught error's status", () => {
      const code = [
        "res.status(500).json({});",
        "res.status(NOT_FOUND).json({});",
        "res.status(HttpStatus.BAD_REQUEST).json({});",
        "res.status(err.statusCode).json({});",
        "res.sendStatus(error?.status);",
        "reply.code(StatusCodes.CONFLICT).send({});",
        "reply.status(e.status).send({});",
      ].join("\n");
      const found = findings(code);
      expect(found["no-manual-status-json"]).toEqual([1, 2, 3, 4, 5]);
      expect(found["no-manual-fastify-code-send"]).toEqual([6, 7]);
      expect(found["no-magic-status-codes"]).toEqual([1]);
    });
  });

  describe("no-throw-literal", () => {
    it("flags thrown strings, numbers, objects, null and undefined", () => {
      const code = [
        'throw "Not found";',
        "throw 'Not found';",
        "throw `User ${id} not found`;",
        "throw 404;",
        "throw -1;",
        "throw { status: 404, message: 'x' };",
        "throw null;",
        "throw undefined;",
        "throw err;",
        "throw new NotFoundError('x');",
      ].join("\n");
      expect(findings(code)["no-throw-literal"]).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8,
      ]);
    });
  });

  describe("no-empty-catch", () => {
    it("flags empty catch blocks and empty .catch() callbacks", () => {
      const code = [
        "try { a(); } catch (e) {}",
        "try { a(); } catch {",
        "}",
        "p.catch(() => {});",
        "p.catch((err) => undefined);",
        "p.catch(e => null);",
        "p.catch(function () {});",
        "p.catch(async () => {});",
      ].join("\n");
      expect(findings(code)["no-empty-catch"]).toEqual([1, 2, 4, 5, 6, 7, 8]);
    });

    it("accepts empty catches that explain themselves and .catch(next)", () => {
      const code = [
        "try { a(); } catch { /* optional: the cache may be missing */ }",
        "try { a(); } catch (e) {",
        "  // ignore: best effort",
        "}",
        "p.catch(next);",
        "p.catch((err) => next(err));",
      ].join("\n");
      expect(findings(code)["no-empty-catch"]).toBeUndefined();
    });
  });

  describe("no-stack-in-response", () => {
    it("flags stack traces sent to clients", () => {
      const code = [
        "res.status(500).json({ message: err.message, stack: err.stack });",
        "res.send(error.stack);",
        "ctx.body = { stack: e.stack };",
        "ctx.response.body = {",
        "  trace: err?.stack,",
        "};",
        "return c.json({ stack: err.stack }, 500);",
        "return Response.json({ stack: error.stack });",
        "return new Response(err.stack, { status: 500 });",
        "reply.send({ stack: err.stack });",
        "ctx.body = err.stack;",
        "res",
        "  .status (500)",
        "  .json({ stack: err.stack });",
      ].join("\n");
      expect(findings(code)["no-stack-in-response"]).toEqual([
        1, 2, 3, 5, 7, 8, 9, 10, 11, 14,
      ]);
    });

    it("accepts logged stacks and stacks sent only in development", () => {
      const code = [
        "console.error(err.stack);",
        "logger.error({ stack: err.stack });",
        'res.json({ stack: process.env.NODE_ENV === "production" ? undefined : err.stack });',
        "res.json({ stack: isDev ? err.stack : undefined });",
        "const message = err.stack.split('\\n')[0];",
      ].join("\n");
      expect(findings(code)["no-stack-in-response"]).toBeUndefined();
    });
  });

  describe("scope per block and function", () => {
    it("flags a swallowed error even when another function throws", () => {
      const code = [
        "async function load() {",
        "  try {",
        "    await run();",
        "  } catch (err) {",
        "    console.error(err);",
        "  }",
        "}",
        "async function find(id) {",
        "  throw new NotFoundError(`User ${id} not found`);",
        "}",
      ].join("\n");
      expect(findings(code)["no-swallowed-errors"]).toEqual([5]);
    });

    it("flags promise .catch() handlers and error handlers that only log", () => {
      const code = [
        "run().catch((err) => console.error(err));",
        "run().catch((err) => { logger.warn(err); next(err); });",
        "app.use((err, req, res, next) => {",
        "  console.error(err);",
        "});",
      ].join("\n");
      const found = findings(code);
      expect(found["no-swallowed-errors"]).toEqual([1, 4]);
      expect(found["require-headers-sent-check"]).toEqual([3]);
    });

    it("checks headersSent per error handler, including typed ones", () => {
      const code = [
        "app.use((err: Error, req: Request, res: Response, next: NextFunction): void => {",
        "  if (res.headersSent) return next(err);",
        "  res.end();",
        "});",
        "app.use(function onError(error, _req, _res, _next) {",
        "  _res.end();",
        "});",
      ].join("\n");
      expect(findings(code)["require-headers-sent-check"]).toEqual([5]);
    });

    it("checks each MCP tool and each function that calls a tool on its own", () => {
      const code = [
        'server.registerTool("a", config, async () => {',
        "  throw new NotFoundError('x');",
        "});",
        'server.registerTool("b", config, async () => {',
        "  try { throw new NotFoundError('x'); } catch (err) { return toMcpToolResult(err); }",
        "});",
        "async function unchecked() {",
        '  return (await client.callTool({ name: "a" })).structuredContent;',
        "}",
        "async function checked() {",
        '  const result = await client.callTool({ name: "a" });',
        "  if (result.isError) throw fromMcpError(result);",
        "}",
        "async function byHand() {",
        '  const result = await client.callTool({ name: "a" });',
        "  if (result.isError) throw new BadGatewayError('x');",
        "}",
      ].join("\n");
      const found = findings(code);
      expect(found["require-mcp-tool-error-result"]).toEqual([1]);
      expect(found["require-mcp-is-error-check"]).toEqual([8]);
      expect(found["use-from-mcp-error"]).toEqual([15]);
    });
  });

  describe("linear time", () => {
    const SIZE = 640 * 1024;
    const repeat = (unit: string): string =>
      unit.repeat(Math.ceil(SIZE / unit.length));

    it.each([
      ["unclosed log calls", repeat("console.log(err, ")],
      ["status calls", repeat("res.status(500).json({ e }); ")],
      ["slashes on one line", repeat("(/ ")],
      ["catch blocks", repeat("try { a() } catch (e) { console.error(e) } ")],
      ["nested braces", "{".repeat(SIZE / 2) + "}".repeat(SIZE / 2)],
      [
        "functions calling tools",
        repeat("function f() { client.callTool(x); } "),
      ],
      ["error handlers", repeat("app.use((err, req, res, next) => { }); ")],
      ["an unterminated string", '"' + "a".repeat(SIZE)],
      ["an unterminated template", "`${" + "a".repeat(SIZE)],
      ["stacks in responses", repeat("res.json({ s: err.stack }); ")],
      ["library errors", repeat("throw new NotFoundException(); ")],
      [
        "long call chains",
        "res" + repeat(".status(500).json({ s: err.stack })"),
      ],
    ])("audits 640 KB of %s quickly", (_name, code) => {
      const started = Date.now();
      auditErrorHandling(code);
      expect(Date.now() - started).toBeLessThan(3000);
    });
  });
});
