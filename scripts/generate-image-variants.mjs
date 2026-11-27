/**
 * Pre-resize public/demo/**.webp into the widths used by src/lib/image-loader.ts.
 * Run during the Cloudflare build (Workers have no on-the-fly image optimiser here).
 * Every variant is re-encoded at the same quality; widths above the original keep the
 * original size (no upscaling) but are still re-encoded, which is far smaller than a copy.
 */
import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const WIDTHS = [384, 640, 960, 1280, 1920];
const ROOT = path.join(process.cwd(), "public", "demo");

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.name.endsWith(".webp") && !/\.w\d+\.webp$/.test(entry.name)) yield p;
  }
}

let made = 0;
for await (const file of walk(ROOT)) {
  const { width } = await sharp(file).metadata();
  for (const w of WIDTHS) {
    const out = file.replace(/\.webp$/, `.w${w}.webp`);
    const exists = await stat(out).then(() => true, () => false);
    if (exists) continue;
    await sharp(file)
      .resize({ width: Math.min(w, width ?? w), withoutEnlargement: true })
      .webp({ quality: 74, effort: 6, smartSubsample: true })
      .toFile(out);
    made++;
  }
}
console.log(`Image variants ready (${made} new files)`);
