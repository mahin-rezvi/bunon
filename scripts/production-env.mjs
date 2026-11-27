import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

/**
 * Production secrets live OUTSIDE the repository (default ~/.config/bunon/production.env,
 * override with BUNON_ENV_FILE) so they can never be committed or embedded by the build.
 */
export function loadProductionEnv() {
  const file = process.env.BUNON_ENV_FILE ?? path.join(homedir(), ".config", "bunon", "production.env");
  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    console.error(`Production env file not found: ${file}`);
    process.exit(1);
  }
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/.exec(line);
    if (m && !line.trimStart().startsWith("#")) env[m[1]] = m[2];
  }
  for (const key of ["DATABASE_URL", "DIRECT_DATABASE_URL", "SESSION_SECRET", "CRON_SECRET"]) {
    if (!env[key]) {
      console.error(`${key} is missing from ${file}`);
      process.exit(1);
    }
  }
  if (env.SESSION_SECRET.length < 32) {
    console.error("SESSION_SECRET must be at least 32 characters");
    process.exit(1);
  }
  return env;
}
