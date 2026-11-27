/**
 * Deploy the built Worker:  npm run cf:deploy   (after npm run cf:build)
 *
 * Uploads ISR pages to the KV cache, then deploys with secrets passed via a temporary
 * file (never as command-line arguments, never written into the repository).
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadProductionEnv } from "./production-env.mjs";

const prod = loadProductionEnv();
const SECRET_KEYS = [
  "DATABASE_URL", // fallback only; the Worker normally connects through Hyperdrive
  "SESSION_SECRET",
  "CRON_SECRET",
  "TEST_GATEWAY_SECRET",
  "ADMIN_EMAIL",
  "EMAIL_FROM",
  "RESEND_API_KEY",
  "SSLCOMMERZ_STORE_ID",
  "SSLCOMMERZ_STORE_PASSWORD",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];
const secrets = Object.fromEntries(SECRET_KEYS.filter((k) => prod[k]).map((k) => [k, prod[k]]));

const run = (cmd, args, env = process.env) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", env });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

// Wrangler's config loader insists on a "local" Hyperdrive string even for remote operations
// (it is only used for local emulation, never uploaded).
const wranglerEnv = { ...process.env, CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: prod.DIRECT_DATABASE_URL };
run("npx", ["opennextjs-cloudflare", "populateCache", "remote"], wranglerEnv);

const dir = mkdtempSync(join(tmpdir(), "bunon-deploy-"));
try {
  const file = join(dir, "secrets.json");
  writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
  run("npx", ["wrangler", "deploy", "--secrets-file", file], wranglerEnv);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
