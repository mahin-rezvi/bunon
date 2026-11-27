/** Apply pending Prisma migrations to the production database before a Cloudflare release. */
import { spawnSync } from "node:child_process";
import { loadProductionEnv } from "./production-env.mjs";

const prod = loadProductionEnv();
if (!prod.DIRECT_DATABASE_URL) {
  console.error("DIRECT_DATABASE_URL is required in the production env file for Cloudflare migrations.");
  process.exit(1);
}

const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: prod.DIRECT_DATABASE_URL },
});
if (result.status !== 0) process.exit(result.status ?? 1);
