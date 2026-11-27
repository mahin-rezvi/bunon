import "server-only";
import { serverEnv } from "@/lib/env";
import { randomToken, sha256 } from "@/lib/crypto";
import { imageInfo, stripJpegMetadata, type ImageFormat } from "./image-header";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_DIMENSION = 2400;

export type StoredImage = { url: string; width: number; height: number };

export class UploadError extends Error {}

type Processed = { data: Uint8Array; width: number; height: number; format: ImageFormat };

/**
 * Node runtime (local driver): validate and re-encode through sharp. Re-encoding strips
 * EXIF/GPS metadata, neutralises polyglot files and caps dimensions.
 * sharp is imported lazily so it is never part of the Cloudflare Worker bundle.
 */
async function processWithSharp(input: Buffer): Promise<Processed> {
  const { default: sharp } = await import("sharp");
  const { data, info } = await sharp(input, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height, format: "webp" };
}

/**
 * Edge runtime (KV driver): no native image codecs. Validate by magic bytes and header
 * dimensions, and strip JPEG metadata segments (EXIF/GPS/XMP) without re-encoding.
 */
function processWithoutCodec(input: Uint8Array): Processed {
  const info = imageInfo(input);
  if (!info) throw new UploadError("Only JPEG, PNG or WebP images are allowed");
  if (info.width > 8000 || info.height > 8000) throw new UploadError("Image dimensions are too large (max 8000 px)");
  const data = info.format === "jpeg" ? stripJpegMetadata(input) : input;
  return { data, width: info.width, height: info.height, format: info.format };
}

async function readUpload(file: File): Promise<Uint8Array> {
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) throw new UploadError("Image must be between 1 byte and 8 MB");
  const input = new Uint8Array(await file.arrayBuffer());
  if (!imageInfo(input)) throw new UploadError("Only JPEG, PNG or WebP images are allowed");
  return input;
}

const CONTENT_TYPES: Record<ImageFormat, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const EXT: Record<ImageFormat, string> = { jpeg: "jpg", png: "png", webp: "webp" };

async function storeLocal(img: Processed, folder: string): Promise<string> {
  const [{ mkdir, writeFile }, path] = await Promise.all([import("node:fs/promises"), import("node:path")]);
  const name = `${randomToken(9).replace(/[^A-Za-z0-9]/g, "")}.${EXT[img.format]}`;
  const dir = path.join(/* turbopackIgnore: true */ process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), img.data);
  return `/uploads/${folder}/${name}`;
}

type KVNamespace = { put(key: string, value: ArrayBuffer | Uint8Array, opts?: { metadata?: unknown }): Promise<void> };

function mediaKv(): KVNamespace {
  const ctx = (globalThis as unknown as Record<symbol, { env: { MEDIA?: KVNamespace } } | undefined>)[Symbol.for("__cloudflare-context__")];
  const kv = ctx?.env.MEDIA;
  if (!kv) throw new UploadError("Media storage (KV binding MEDIA) is not configured");
  return kv;
}

async function storeKv(img: Processed, folder: string): Promise<string> {
  const key = `${folder}/${randomToken(12).replace(/[^A-Za-z0-9]/g, "")}.${EXT[img.format]}`;
  await mediaKv().put(key, img.data, { metadata: { contentType: CONTENT_TYPES[img.format] } });
  return `/media/${key}`;
}

async function storeCloudinary(img: Processed, folder: string): Promise<string> {
  const env = serverEnv();
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
    throw new UploadError("Cloudinary is not configured");
  }
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = sha256(`folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`);
  const form = new FormData();
  form.set("file", new Blob([img.data as BlobPart], { type: CONTENT_TYPES[img.format] }));
  form.set("api_key", env.CLOUDINARY_API_KEY);
  form.set("timestamp", timestamp);
  form.set("folder", folder);
  form.set("signature", signature);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`, { method: "POST", body: form });
  const body = (await res.json()) as { secure_url?: string; error?: { message: string } };
  if (!res.ok || !body.secure_url) throw new UploadError(body.error?.message ?? "Upload failed");
  return body.secure_url;
}

export async function storeImage(file: File, folder = "products"): Promise<StoredImage> {
  const driver = serverEnv().STORAGE_DRIVER;
  const input = await readUpload(file);
  const img = driver === "local" ? await processWithSharp(Buffer.from(input)) : processWithoutCodec(input);
  const url =
    driver === "cloudinary" ? await storeCloudinary(img, folder) : driver === "kv" ? await storeKv(img, folder) : await storeLocal(img, folder);
  return { url, width: img.width, height: img.height };
}
