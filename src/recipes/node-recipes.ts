import type { SupportedFramework, SupportedValidator } from "../interfaces";
import {
  compose,
  type IRecipe,
  type IValidatorParts,
  OPTIONS,
  withValidator,
} from "./recipe-parts";

/**
 * Recipes for Node.js servers.
 */
export const NODE_RECIPES: Record<
  Extract<
    SupportedFramework,
    "express" | "fastify" | "hono" | "koa" | "nestjs" | "restify"
  >,
  (parts?: IValidatorParts, validator?: SupportedValidator) => IRecipe
> = {
  express: (parts, validator) => {
    // Zod has its own Express interceptor: schema.parse() can be called
    // anywhere, and the interceptor turns its errors into 400s.
    if (validator === "zod") {
      return {
        lines: [
          'import express from "express";',
          'import { z } from "zod";',
          'import { KitZodExpressInterceptor } from "@wthek/zod-express-interceptor";',
          "import {",
          "  KitExpressMiddleware,",
          "  KitExpressNotFoundHandler,",
          '} from "@wthek/express-middleware";',
          'import { NotFoundError } from "http-error-kit";',
          "",
          "const CreateUser = z.object({",
          "  name: z.string().min(1),",
          "  age: z.number().int().min(18),",
          "});",
          "",
          "const app = express();",
          "app.use(express.json());",
          "",
          'app.get("/users/:id", (req) => {',
          "  throw new NotFoundError(`User ${req.params.id} not found`);",
          "});",
          "",
          'app.post("/users", (req, res) => {',
          "  res.status(201).json(CreateUser.parse(req.body));",
          "});",
          "",
          "// After all routes: Zod errors, unknown routes, then every error",
          "app.use(KitZodExpressInterceptor());",
          "app.use(KitExpressNotFoundHandler());",
          `app.use(KitExpressMiddleware(${OPTIONS}));`,
          "",
          "app.listen(3000);",
        ],
        packages: [
          "@wthek/express-middleware",
          "@wthek/zod-express-interceptor",
          "http-error-kit",
          "zod",
        ],
        usesValidator: true,
      };
    }
    return {
      lines: compose(
        ['import express from "express";'],
        [
          "import {",
          "  KitExpressMiddleware,",
          "  KitExpressNotFoundHandler,",
          '} from "@wthek/express-middleware";',
          'import { NotFoundError } from "http-error-kit";',
        ],
        [
          "const app = express();",
          "app.use(express.json());",
          "",
          'app.get("/users/:id", (req) => {',
          "  throw new NotFoundError(`User ${req.params.id} not found`);",
          "});",
          ...(parts
            ? [
                "",
                'app.post("/users", (req, res) => {',
                "  res.status(201).json(parseCreateUser(req.body));",
                "});",
              ]
            : []),
          "",
          "// After all routes: unknown routes, then every error",
          "app.use(KitExpressNotFoundHandler());",
          `app.use(KitExpressMiddleware(${OPTIONS}));`,
          "",
          "app.listen(3000);",
        ],
        parts,
      ),
      packages: withValidator(["@wthek/express-middleware"], parts),
      usesValidator: true,
    };
  },

  fastify: (parts) => ({
    lines: compose(
      ['import Fastify from "fastify";'],
      [
        "import {",
        "  KitFastifyMiddleware,",
        "  KitFastifyNotFoundHandler,",
        '} from "@wthek/fastify-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const app = Fastify();",
        "",
        "// Before the routes: every error, then unknown routes",
        `KitFastifyMiddleware(app, ${OPTIONS});`,
        "app.setNotFoundHandler(KitFastifyNotFoundHandler());",
        "",
        'app.get<{ Params: { id: string } }>("/users/:id", async (request) => {',
        "  throw new NotFoundError(`User ${request.params.id} not found`);",
        "});",
        ...(parts
          ? [
              "",
              'app.post("/users", async (request, reply) => {',
              "  return reply.code(201).send(parseCreateUser(request.body));",
              "});",
            ]
          : []),
        "",
        "app.listen({ port: 3000 });",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/fastify-middleware"], parts),
    usesValidator: true,
  }),

  hono: (parts) => ({
    lines: compose(
      ['import { Hono } from "hono";'],
      [
        "import {",
        "  KitHonoMiddleware,",
        "  KitHonoNotFoundHandler,",
        '} from "@wthek/hono-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const app = new Hono();",
        "",
        "// Before the routes: every error, then unknown routes",
        `KitHonoMiddleware(app, ${OPTIONS});`,
        "app.notFound(KitHonoNotFoundHandler());",
        "",
        'app.get("/users/:id", (c) => {',
        '  throw new NotFoundError(`User ${c.req.param("id")} not found`);',
        "});",
        ...(parts
          ? [
              "",
              'app.post("/users", async (c) =>',
              "  c.json(parseCreateUser(await c.req.json()), 201),",
              ");",
            ]
          : []),
        "",
        "// Bun, Deno and Cloudflare Workers serve the default export",
        "export default app;",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/hono-middleware"], parts),
    steps: [
      "On Node.js, serve it with @hono/node-server: serve({ fetch: app.fetch, port: 3000 }).",
      "Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
    ],
    usesValidator: true,
  }),

  koa: (parts) => ({
    lines: compose(
      [
        'import Koa from "koa";',
        ...(parts ? ['import { bodyParser } from "@koa/bodyparser";'] : []),
      ],
      [
        'import { KitKoaMiddleware, KitKoaNotFoundHandler } from "@wthek/koa-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const app = new Koa();",
        "",
        "// At the top of the stack: every error, then unknown routes",
        `KitKoaMiddleware(app, ${OPTIONS});`,
        "app.use(KitKoaNotFoundHandler());",
        ...(parts ? ["app.use(bodyParser());"] : []),
        "",
        "app.use(async (ctx, next) => {",
        "  const user = ctx.path.match(/^\\/users\\/([^/]+)$/);",
        '  if (ctx.method === "GET" && user) {',
        "    throw new NotFoundError(`User ${user[1]} not found`);",
        "  }",
        ...(parts
          ? [
              '  if (ctx.method === "POST" && ctx.path === "/users") {',
              "    ctx.status = 201;",
              "    ctx.body = parseCreateUser(ctx.request.body);",
              "    return;",
              "  }",
            ]
          : []),
        "  await next();",
        "});",
        "",
        "app.listen(3000);",
      ],
      parts,
    ),
    packages: withValidator(
      parts
        ? ["@wthek/koa-middleware", "@koa/bodyparser"]
        : ["@wthek/koa-middleware"],
      parts,
    ),
    usesValidator: true,
  }),

  nestjs: (parts) => ({
    lines: compose(
      [
        'import "reflect-metadata";',
        "import {",
        ...(parts ? ["  Body,"] : []),
        "  Controller,",
        "  Get,",
        "  Module,",
        "  Param,",
        ...(parts ? ["  Post,"] : []),
        '} from "@nestjs/common";',
        'import { NestFactory } from "@nestjs/core";',
      ],
      [
        'import { KitNestJsMiddleware } from "@wthek/nestjs-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        '@Controller("users")',
        "class UsersController {",
        '  @Get(":id")',
        '  find(@Param("id") id: string) {',
        "    throw new NotFoundError(`User ${id} not found`);",
        "  }",
        ...(parts
          ? [
              "",
              "  @Post()",
              "  create(@Body() body: unknown) {",
              "    return parseCreateUser(body);",
              "  }",
            ]
          : []),
        "}",
        "",
        "@Module({ controllers: [UsersController] })",
        "class AppModule {}",
        "",
        "async function bootstrap() {",
        "  const app = await NestFactory.create(AppModule);",
        "  // Works with the Express and the Fastify adapter; Nest's own 404s",
        "  // and HttpExceptions are answered in the kit's format too",
        `  KitNestJsMiddleware(app, ${OPTIONS});`,
        "  await app.listen(3000);",
        "}",
        "bootstrap();",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/nestjs-middleware"], parts),
    steps: [
      "Copy the controller into your module (or keep the module above); the filter is global.",
      "Decorators need experimentalDecorators and emitDecoratorMetadata in tsconfig.json, as in every NestJS project.",
    ],
    usesValidator: true,
  }),

  restify: (parts) => ({
    lines: compose(
      ['import restify from "restify";'],
      [
        "import {",
        "  KitRestifyMiddleware,",
        "  KitRestifyNotFoundHandler,",
        '} from "@wthek/restify-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const server = restify.createServer();",
        "server.use(restify.plugins.bodyParser());",
        "",
        'server.get("/users/:id", async (req) => {',
        "  throw new NotFoundError(`User ${req.params.id} not found`);",
        "});",
        ...(parts
          ? [
              "",
              'server.post("/users", async (req, res) => {',
              "  res.send(201, parseCreateUser(req.body));",
              "});",
            ]
          : []),
        "",
        "// Unknown routes, then every error",
        'server.on("NotFound", KitRestifyNotFoundHandler());',
        `server.on("restifyError", KitRestifyMiddleware(${OPTIONS}));`,
        "",
        "server.listen(3000);",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/restify-middleware"], parts),
    steps: [
      "Restify 10 and 11 run on Node.js 22 or earlier; on Node.js 23 or later, use Restify 12.",
      "Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
    ],
    usesValidator: true,
  }),
};
