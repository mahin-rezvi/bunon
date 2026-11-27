/** Cloudflare build alias for `sharp` (native, unavailable on Workers). The KV storage driver never calls it. */
export default function sharpUnavailable(): never {
  throw new Error("sharp is not available on Cloudflare Workers");
}
