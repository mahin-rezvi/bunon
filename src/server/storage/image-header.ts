/**
 * Dependency-free image inspection that works in any JS runtime (Node, Workers).
 * Reads the format and pixel dimensions from file headers and can remove JPEG
 * metadata segments (APP1 EXIF/XMP incl. GPS, APP13 IPTC) without re-encoding.
 */
export type ImageFormat = "jpeg" | "png" | "webp";

const u16be = (b: Uint8Array, o: number) => (b[o]! << 8) | b[o + 1]!;
const u32be = (b: Uint8Array, o: number) => ((b[o]! << 24) | (b[o + 1]! << 16) | (b[o + 2]! << 8) | b[o + 3]!) >>> 0;
const u16le = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8);
const u24le = (b: Uint8Array, o: number) => b[o]! | (b[o + 1]! << 8) | (b[o + 2]! << 16);
const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

export function imageInfo(b: Uint8Array): { format: ImageFormat; width: number; height: number } | null {
  if (b.length < 30) return null;

  // PNG: signature + IHDR
  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG" && ascii(b, 12, 4) === "IHDR") {
    return { format: "png", width: u32be(b, 16), height: u32be(b, 20) };
  }

  // WebP: RIFF....WEBP + VP8 / VP8L / VP8X
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") {
    const chunk = ascii(b, 12, 4);
    if (chunk === "VP8 " && b.length >= 30) return { format: "webp", width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
    if (chunk === "VP8L" && b.length >= 25) {
      const bits = b[21]! | (b[22]! << 8) | (b[23]! << 16) | (b[24]! << 24);
      return { format: "webp", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
    if (chunk === "VP8X" && b.length >= 30) return { format: "webp", width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
    return null;
  }

  // JPEG: walk segments until a Start-Of-Frame marker
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    let o = 2;
    while (o + 9 < b.length) {
      if (b[o] !== 0xff) return null;
      const marker = b[o + 1]!;
      if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
        o += 2;
        continue;
      }
      const len = u16be(b, o + 2);
      const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
      if (isSof) return { format: "jpeg", height: u16be(b, o + 5), width: u16be(b, o + 7) };
      o += 2 + len;
    }
  }
  return null;
}

/** Remove APP1 (EXIF/XMP, incl. GPS) and APP13 (IPTC) segments from a JPEG. */
export function stripJpegMetadata(b: Uint8Array): Uint8Array {
  if (!(b[0] === 0xff && b[1] === 0xd8)) return b;
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let o = 2;
  while (o + 4 <= b.length && b[o] === 0xff) {
    const marker = b[o + 1]!;
    if (marker === 0xda) break; // Start Of Scan: the rest is image data
    const len = u16be(b, o + 2);
    if (marker !== 0xe1 && marker !== 0xed) parts.push(b.subarray(o, o + 2 + len));
    o += 2 + len;
  }
  parts.push(b.subarray(o));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}
