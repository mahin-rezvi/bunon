import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@generated/prisma/client";

/**
 * Database access for both runtimes:
 *
 * - Node (dev, tests, `next start`): one PrismaClient (and pg pool) per process.
 * - Cloudflare Workers: sockets cannot be shared between requests, so each request
 *   gets its own client, keyed on that request's ExecutionContext and connected
 *   through Hyperdrive (pooled, low-latency Postgres). It is garbage-collected with
 *   the request.
 *
 * `db` is a thin proxy so the rest of the codebase keeps a single import.
 */
const isWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const perRequest = new WeakMap<object, PrismaClient>();

function nodeClient(): PrismaClient {
  globalForPrisma.prisma ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 10 }),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  return globalForPrisma.prisma;
}

type WorkerContext = { env: { HYPERDRIVE?: { connectionString: string } }; ctx: object };

function workersClient(): PrismaClient {
  // Resolved lazily so the Node build never needs the Cloudflare runtime.
  const getContext = (globalThis as unknown as Record<symbol, WorkerContext | undefined>)[Symbol.for("__cloudflare-context__")];
  if (!getContext) throw new Error("Cloudflare request context unavailable");
  const { env, ctx } = getContext;
  let client = perRequest.get(ctx);
  if (!client) {
    const connectionString = env.HYPERDRIVE?.connectionString ?? process.env.DATABASE_URL;
    client = new PrismaClient({
      adapter: new PrismaPg({ connectionString, max: 3, maxUses: 1, connectionTimeoutMillis: 8_000 }),
      log: ["error"],
    });
    perRequest.set(ctx, client);
  }
  return client;
}

function current(): PrismaClient {
  return isWorkers ? workersClient() : nodeClient();
}

export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = current();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
