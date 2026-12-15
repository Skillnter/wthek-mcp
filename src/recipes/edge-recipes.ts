import type { SupportedFramework, SupportedValidator } from "../interfaces";
import {
  compose,
  type IRecipe,
  type IValidatorParts,
  OPTIONS,
  withValidator,
} from "./recipe-parts";

/**
 * Recipes for Next.js and the edge, Bun and Deno runtimes.
 */
export const EDGE_RECIPES: Record<
  Extract<SupportedFramework, "nextjs" | "workers" | "elysia" | "oak">,
  (parts?: IValidatorParts, validator?: SupportedValidator) => IRecipe
> = {
  nextjs: (parts) => ({
    lines: [
      "// app/api/users/[id]/route.ts",
      'import { KitNextRouteHandler } from "@wthek/next-error-handler";',
      'import { NotFoundError } from "http-error-kit";',
      "",
      "export const GET = KitNextRouteHandler(",
      "  async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {",
      "    const { id } = await params;",
      "    throw new NotFoundError(`User ${id} not found`);",
      "  },",
      `  ${OPTIONS},`,
      ");",
      ...(parts
        ? [
            "",
            "// app/api/users/route.ts",
            ...parts.imports,
            'import { KitNextRouteHandler } from "@wthek/next-error-handler";',
            "",
            ...parts.schema,
            "",
            "export const POST = KitNextRouteHandler(",
            "  async (req: Request) =>",
            "    Response.json(parseCreateUser(await req.json()), { status: 201 }),",
            `  ${OPTIONS},`,
            ");",
          ]
        : []),
      "",
      "// app/api/[...path]/route.ts: unknown API routes in the kit's format",
      'import { KitNextNotFoundHandler } from "@wthek/next-error-handler";',
      "",
      "const notFound = KitNextNotFoundHandler();",
      "export { notFound as GET, notFound as POST, notFound as PUT, notFound as DELETE };",
      "",
      "// app/users/actions.ts: server actions return { ok, statusCode, error }",
      '"use server";',
      'import { KitNextServerAction } from "@wthek/next-error-handler";',
      'import { NotFoundError } from "http-error-kit";',
      "",
      "export const deleteUser = KitNextServerAction(async (id: string) => {",
      "  throw new NotFoundError(`User ${id} not found`);",
      `}, ${OPTIONS});`,
    ],
    packages: withValidator(["@wthek/next-error-handler"], parts),
    steps: [
      "Each block above is its own file; the comment on its first line names it.",
      "redirect() and notFound() keep working inside the wrappers. Route handlers need Next.js 13.2 or later, server actions 13.4 or later.",
    ],
    usesValidator: true,
  }),

  workers: (parts) => ({
    lines: compose(
      [],
      [
        "import {",
        "  KitWorkersMiddleware,",
        "  KitWorkersNotFoundHandler,",
        '} from "@wthek/workers-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const notFound = KitWorkersNotFoundHandler();",
        "",
        "export default {",
        "  fetch: KitWorkersMiddleware(async (request: Request) => {",
        "    const { pathname } = new URL(request.url);",
        "    const user = pathname.match(/^\\/users\\/([^/]+)$/);",
        '    if (request.method === "GET" && user) {',
        "      throw new NotFoundError(`User ${user[1]} not found`);",
        "    }",
        ...(parts
          ? [
              '    if (request.method === "POST" && pathname === "/users") {',
              "      return Response.json(parseCreateUser(await request.json()), {",
              "        status: 201,",
              "      });",
              "    }",
            ]
          : []),
        "    return notFound(request);",
        `  }, ${OPTIONS}),`,
        "};",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/workers-middleware"], parts),
    usesValidator: true,
  }),

  elysia: (parts) => ({
    lines: compose(
      ['import { Elysia } from "elysia";'],
      [
        'import { KitElysiaMiddleware } from "@wthek/elysia-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const app = new Elysia();",
        "",
        "// Before the routes; unknown routes are answered too",
        `KitElysiaMiddleware(app, ${OPTIONS});`,
        "",
        'app.get("/users/:id", ({ params }) => {',
        "  throw new NotFoundError(`User ${params.id} not found`);",
        "});",
        ...(parts
          ? [
              "",
              'app.post("/users", ({ body, set }) => {',
              "  const user = parseCreateUser(body);",
              "  set.status = 201;",
              "  return user;",
              "});",
            ]
          : []),
        "",
        "app.listen(3000);",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/elysia-middleware"], parts),
    usesValidator: true,
  }),

  oak: (parts) => ({
    lines: compose(
      ['import { Application, Router } from "@oak/oak";'],
      [
        'import { KitOakMiddleware, KitOakNotFoundHandler } from "@wthek/oak-middleware";',
        'import { NotFoundError } from "http-error-kit";',
      ],
      [
        "const app = new Application();",
        "",
        "// At the top of the stack: every error, then unknown routes",
        `app.use(KitOakMiddleware(${OPTIONS}));`,
        "app.use(KitOakNotFoundHandler());",
        "",
        "const router = new Router();",
        'router.get("/users/:id", (ctx) => {',
        "  throw new NotFoundError(`User ${ctx.params.id} not found`);",
        "});",
        ...(parts
          ? [
              'router.post("/users", async (ctx) => {',
              "  ctx.response.status = 201;",
              "  ctx.response.body = parseCreateUser(await ctx.request.body.json());",
              "});",
            ]
          : []),
        "",
        "app.use(router.routes());",
        "app.use(router.allowedMethods());",
        "",
        "await app.listen({ port: 8000 });",
      ],
      parts,
    ),
    packages: withValidator(["@wthek/oak-middleware"], parts),
    steps: [
      "Oak is published on JSR: deno add jsr:@oak/oak on Deno (add the packages above with the npm: prefix), npx jsr add @oak/oak on Node.js. With npm 12 or later, first add allow-remote=root to the project's .npmrc: npm refuses JSR's tarballs by default.",
      "Throw named error classes (e.g. NotFoundError, BadRequestError) inside route handlers.",
    ],
    usesValidator: true,
  }),
};
