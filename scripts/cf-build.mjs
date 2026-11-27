/**
 * Build for Cloudflare Workers (OpenNext).
 *
 *   BUNON_SITE_URL=https://saree.<subdomain>.workers.dev npm run cf:build
 *
 * 1. Generates the Prisma client for the `cloudflare` (workerd) runtime.
 * 2. Pre-resizes demo artwork for the build-time image loader.
 * 3. Hides local `.env` files so OpenNext doesn't embed development values in the Worker.
 * 4. Runs `opennextjs-cloudflare build` (prerenders against the production database).
 * 5. Always restores `.env` and the Node Prisma client afterwards.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { loadProductionEnv } from "./production-env.mjs";

const run = (cmd, args, env = process.env) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", env, shell: false });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed (${r.status})`);
};

const prod = loadProductionEnv();
const siteUrl = process.env.BUNON_SITE_URL ?? prod.BUNON_SITE_URL ?? prod.NEXT_PUBLIC_SITE_URL;
if (!siteUrl || !/^https:\/\//.test(siteUrl)) {
  console.error("Set BUNON_SITE_URL or NEXT_PUBLIC_SITE_URL in the production env file to the public https:// origin of the Worker.");
  process.exit(1);
}

const CF_SCHEMA = "prisma/.schema.cloudflare.prisma";
const HIDDEN = [".env", ".env.local", ".env.production", ".env.production.local"].filter((f) => existsSync(f));

try {
  const schema = readFileSync("prisma/schema.prisma", "utf8").replace(
    '  output   = "../generated/prisma"',
    '  output   = "../generated/prisma"\n  runtime  = "cloudflare"',
  );
  if (!schema.includes('runtime  = "cloudflare"')) throw new Error("Could not set the Prisma runtime");
  writeFileSync(CF_SCHEMA, schema);
  run("npx", ["prisma", "generate", "--schema", CF_SCHEMA], { ...process.env, DATABASE_URL: prod.DIRECT_DATABASE_URL });

  run("node", ["scripts/generate-image-variants.mjs"]);

  for (const f of HIDDEN) renameSync(f, `${f}.cf-hidden`);
  run("npx", ["opennextjs-cloudflare", "build"], {
    ...process.env,
    CLOUDFLARE_BUILD: "true",
    NODE_ENV: "production",
    NEXT_PUBLIC_SITE_URL: siteUrl,
    NEXT_PUBLIC_BRAND_NAME: process.env.NEXT_PUBLIC_BRAND_NAME ?? "Bunon",
    NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE ?? "true",
    NEXT_PUBLIC_ENABLE_3D: process.env.NEXT_PUBLIC_ENABLE_3D ?? "true",
    // Build-time prerendering reads the production catalogue.
    DATABASE_URL: prod.DIRECT_DATABASE_URL,
    SESSION_SECRET: prod.SESSION_SECRET,
    PAYMENTS_MODE: prod.PAYMENTS_MODE ?? "test",
    TEST_GATEWAY_SECRET: prod.TEST_GATEWAY_SECRET,
    STORAGE_DRIVER: "kv",
  });
} finally {
  for (const f of HIDDEN) if (existsSync(`${f}.cf-hidden`)) renameSync(`${f}.cf-hidden`, f);
  rmSync(CF_SCHEMA, { force: true });
  spawnSync("npx", ["prisma", "generate"], { stdio: "inherit" }); // restore the Node client
}
