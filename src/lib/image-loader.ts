/**
 * next/image loader used for the Cloudflare build (no image-optimisation service).
 * Demo artwork is pre-resized at build time (scripts/generate-image-variants.mjs) into
 * fixed widths. Each srcset candidate maps to the smallest variant covering ≥ 75% of it,
 * so a 3x phone gets the 960px file rather than 1280px: the extra resolution is barely
 * visible on a small screen but costs ~4x the bytes on slow networks. (Zoom requests a
 * much larger size, so full detail is still available on demand.)
 * Other images (admin uploads in KV) are served as stored.
 */
const WIDTHS = [384, 640, 960, 1280, 1920];

export default function cloudflareImageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  if (!src.startsWith("/demo/") || !src.endsWith(".webp")) return src;
  const w = WIDTHS.find((x) => x >= width * 0.75) ?? WIDTHS[WIDTHS.length - 1]!;
  return src.replace(/\.webp$/, `.w${w}.webp`);
}
