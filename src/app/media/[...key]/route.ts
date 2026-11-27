import { NextResponse } from "next/server";

type KV = { getWithMetadata<M>(key: string, type: "arrayBuffer"): Promise<{ value: ArrayBuffer | null; metadata: M | null }> };

/** Serves admin-uploaded images stored in the Workers KV namespace `MEDIA`. Keys are random and immutable. */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  if (!/^[a-z]+\/[A-Za-z0-9]+\.(jpg|png|webp)$/.test(path)) return new NextResponse("Not found", { status: 404 });
  const ctx = (globalThis as unknown as Record<symbol, { env: { MEDIA?: KV } } | undefined>)[Symbol.for("__cloudflare-context__")];
  const kv = ctx?.env.MEDIA;
  if (!kv) return new NextResponse("Not found", { status: 404 });
  const { value, metadata } = await kv.getWithMetadata<{ contentType?: string }>(path, "arrayBuffer");
  if (!value) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(value, {
    headers: {
      "Content-Type": metadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
