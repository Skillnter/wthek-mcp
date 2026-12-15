/**
 * Verifies the package as users receive it, not the source tree:
 *  1. packs it with `npm pack`,
 *  2. checks every entry point (main, module, types, exports, bin) is in the tarball,
 *  3. installs the tarball into an empty project,
 *  4. loads it there with require() and import(),
 *  5. for MCP servers (test/fixtures/tool-manifest.json exists), starts the installed bin,
 *     lists its tools against the manifest and calls each tool with its sample arguments.
 *
 * Run after `npm run build`. Needs network access to install dependencies.
 * Usage: node scripts/verify-package.mjs
 */
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const manifestPath = join(root, "test", "fixtures", "tool-manifest.json");
const failures = [];

const check = (ok, message) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${message}`);
  if (!ok) {
    failures.push(message);
  }
};

const toPackedPath = (target) => target.replace(/^\.\//, "");

/** Collects every file path that exports points to, skipping patterns. */
const collectExportTargets = (value, targets = []) => {
  if (typeof value === "string") {
    if (value.indexOf("*") === -1) {
      targets.push(value);
    }
  } else if (value && typeof value === "object") {
    for (const nested of Object.values(value)) {
      collectExportTargets(nested, targets);
    }
  }
  return targets;
};

const listEntryPoints = () => {
  const bins =
    typeof pkg.bin === "string" ? [pkg.bin] : Object.values(pkg.bin ?? {});
  const fields = [pkg.main, pkg.module, pkg.types, pkg.typings].filter(Boolean);
  return [
    ...new Set([...fields, ...bins, ...collectExportTargets(pkg.exports)]),
  ];
};

/**
 * Reads the tarball entry from `npm pack --json`. npm 10 and 11 print an array of
 * tarballs; npm 12 prints an object keyed by package name.
 */
const readPackOutput = (output) => {
  const parsed = JSON.parse(output);
  const entries = Array.isArray(parsed) ? parsed : Object.values(parsed ?? {});
  const packed = entries.find(
    (entry) => entry && entry.filename && Array.isArray(entry.files),
  );
  if (!packed) {
    throw new Error(
      `Unexpected npm pack --json output: ${output.slice(0, 300)}`,
    );
  }
  return packed;
};

const pack = (work) => {
  const packed = readPackOutput(
    execFileSync("npm", ["pack", "--json", "--pack-destination", work], {
      cwd: root,
      encoding: "utf8",
    }),
  );
  return {
    files: packed.files.map((file) => file.path),
    tarball: join(work, packed.filename),
  };
};

const checkTarball = (files) => {
  for (const target of listEntryPoints()) {
    check(
      files.indexOf(toPackedPath(target)) !== -1,
      `packed entry point ${target}`,
    );
  }
  check(files.indexOf("package.json") !== -1, "packed package.json");
  check(
    files.some((file) => /^readme/i.test(file)),
    "packed README",
  );
  check(
    files.some((file) => /^licen[cs]e/i.test(file)),
    "packed LICENSE",
  );
};

const install = (work, tarball) => {
  const app = join(work, "app");
  mkdirSync(app);
  writeFileSync(
    join(app, "package.json"),
    JSON.stringify({
      name: "verify-package-app",
      private: true,
      version: "0.0.0",
    }),
  );
  execFileSync(
    "npm",
    ["install", tarball, "--no-audit", "--no-fund", "--loglevel=error"],
    {
      cwd: app,
      stdio: "inherit",
    },
  );
  return app;
};

/** The first error line a failed child process printed, e.g. "Error: Cannot find module './constants'". */
const describeFailure = (error) => {
  const output = `${error.stderr ?? ""}\n${error.message}`.split("\n");
  return (output.find((line) => /Error/.test(line)) ?? output[0]).trim();
};

const runNode = (app, args) =>
  execFileSync(process.execPath, args, {
    cwd: app,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();

const checkLoads = (app) => {
  const name = JSON.stringify(pkg.name);
  try {
    const keys = runNode(app, [
      "-e",
      `console.log(Object.keys(require(${name})).length)`,
    ]);
    check(Number(keys) > 0, `require(${name}) exposes ${keys} exports`);
  } catch (error) {
    check(false, `require(${name}) failed: ${describeFailure(error)}`);
  }
  try {
    const keys = runNode(app, [
      "--input-type=module",
      "-e",
      `const m = await import(${name}); console.log(Object.keys(m).length)`,
    ]);
    check(Number(keys) > 0, `import(${name}) exposes ${keys} exports`);
  } catch (error) {
    check(false, `import(${name}) failed: ${describeFailure(error)}`);
  }
};

const checkMcpServer = async (app) => {
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const appRequire = createRequire(join(app, "package.json"));
  const { Client } = appRequire("@modelcontextprotocol/sdk/client/index.js");
  const { StdioClientTransport } = appRequire(
    "@modelcontextprotocol/sdk/client/stdio.js",
  );
  const binPath =
    typeof pkg.bin === "string" ? pkg.bin : Object.values(pkg.bin)[0];

  const client = new Client({ name: "verify-package", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({
      args: [join(app, "node_modules", pkg.name, binPath)],
      command: process.execPath,
    }),
  );
  try {
    const { tools } = await client.listTools();
    const names = tools.map((tool) => tool.name).sort();
    check(
      JSON.stringify(names) === JSON.stringify([...manifest.tools].sort()),
      `installed bin lists the manifest tools (${names.length})`,
    );
    check(
      client.getServerVersion()?.version === pkg.version,
      `server reports version ${pkg.version}`,
    );
    for (const [name, args] of Object.entries(manifest.samples ?? {})) {
      const result = await client.callTool({ arguments: args, name });
      check(
        !result.isError && Boolean(result.structuredContent),
        `tool call ${name}`,
      );
    }
  } finally {
    await client.close();
  }
};

const main = async () => {
  const work = mkdtempSync(join(tmpdir(), "verify-package-"));
  try {
    const { files, tarball } = pack(work);
    checkTarball(files);
    const app = install(work, tarball);
    checkLoads(app);
    if (existsSync(manifestPath)) {
      await checkMcpServer(app);
    }
  } finally {
    rmSync(work, { force: true, recursive: true });
  }
  if (failures.length > 0) {
    console.error(`\n${failures.length} package check(s) failed.`);
    process.exit(1);
  }
  console.log(`\n${pkg.name}@${pkg.version} package checks passed.`);
};

await main();
