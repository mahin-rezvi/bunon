import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";
/** Set by scripts/cf-build.mjs: build for Cloudflare Workers via OpenNext. */
const isCloudflare = process.env.CLOUDFLARE_BUILD === "true";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  {
    key: "Content-Security-Policy",
    value: ["frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'"].join("; "),
  },
  ...(isProd ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // On Workers, swap the native image library for a stub (uploads use the KV driver there).
  ...(isCloudflare ? { turbopack: { resolveAlias: { sharp: "./src/lib/sharp-unavailable.ts" } } } : {}),
  // Turbopack's wasm loader traces with a very broad pattern; keep build tooling, unused
  // database engines and static files out of the server trace (and so out of the Worker).
  ...(isCloudflare
    ? {
        outputFileTracingExcludes: {
          "*": [
            "public/**", "docs/**", "tests/**", "scripts/**", "prisma/**", ".open-next/**", ".wrangler/**", ".git/**",
            "node_modules/@prisma/studio-core/**", "node_modules/@prisma/dev/**", "node_modules/@prisma/engines/**",
            "node_modules/@prisma/fetch-engine/**", "node_modules/@prisma/get-platform/**", "node_modules/prisma/**",
            "node_modules/@electric-sql/**", "node_modules/@prisma/client/runtime/*sqlite*", "node_modules/@prisma/client/runtime/*mysql*",
            "node_modules/@prisma/client/runtime/*sqlserver*", "node_modules/@prisma/client/runtime/*cockroachdb*",
            "node_modules/@prisma/client/runtime/*small_bg*", "node_modules/@prisma/client/runtime/*.map",
            "node_modules/workerd/**", "node_modules/@cloudflare/**", "node_modules/wrangler/**", "node_modules/miniflare/**",
            "node_modules/@next/swc-*/**", "node_modules/esbuild/**", "node_modules/@esbuild/**", "node_modules/@rolldown/**",
            "node_modules/rolldown/**", "node_modules/lightningcss*/**", "node_modules/@ast-grep/**", "node_modules/typescript/**",
            "node_modules/@tailwindcss/**", "node_modules/tailwindcss/**", "node_modules/three/**", "node_modules/@types/**",
            "node_modules/sharp/**", "node_modules/@img/**", "node_modules/playwright*/**", "node_modules/@playwright/**",
            "node_modules/vitest/**", "node_modules/@vitest/**", "node_modules/vite/**", "node_modules/eslint*/**",
            "node_modules/@typescript-eslint/**", "node_modules/@opennextjs/**", "node_modules/@axe-core/**", "node_modules/axe-core/**",
            // Only Prisma's PostgreSQL query compiler (in generated/) is needed; next/og is unused.
            "node_modules/**/*.wasm", "node_modules/next/dist/compiled/@vercel/og/**", "node_modules/@dimforge/**",
            "node_modules/next/dist/compiled/@mswjs/**",
          ],
        },
      }
    : {}),
  experimental: {
    // Admin image uploads go through a Server Action (8 MB files + multipart overhead).
    // This limit is global; storefront actions validate and rate-limit their own small inputs.
    serverActions: { bodySizeLimit: "9mb" },
  },
  images: isCloudflare
    ? {
        // No on-the-fly optimiser on Workers here: demo art is pre-resized at build time.
        loader: "custom",
        loaderFile: "./src/lib/image-loader.ts",
        deviceSizes: [360, 480, 640, 768, 1024, 1280, 1600, 1920],
        imageSizes: [64, 96, 128, 200, 256, 320],
      }
    : {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75, 85],
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1600, 1920],
    imageSizes: [64, 96, 128, 200, 256, 320],
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
      },
  /**
   * Locale and sign-in redirects, handled by the router (no middleware/proxy runs).
   * Order matters: the first matching rule wins.
   */
  async redirects() {
    const noSession = [
      { type: "cookie" as const, key: "sid" },
      { type: "cookie" as const, key: "__Host-sid" },
    ];
    const sections = "sarees|product|category|collections|journal|guide|policies|track|cart|checkout|login|register|account|our-story|order";
    return [
      // Signed-out fast path (layouts and every Server Action still enforce auth).
      { source: "/admin/:path*", missing: noSession, destination: "/en/login?next=/admin", permanent: false },
      { source: "/:locale(en|bn)/account/:path*", missing: noSession, destination: "/:locale/login?next=/:locale/account", permanent: false },
      // "/" → saved language → browser language → English.
      { source: "/", has: [{ type: "cookie", key: "locale", value: "bn" }], destination: "/bn", permanent: false },
      { source: "/", has: [{ type: "cookie", key: "locale", value: "en" }], destination: "/en", permanent: false },
      { source: "/", has: [{ type: "header", key: "accept-language", value: "bn.*" }], destination: "/bn", permanent: false },
      { source: "/", destination: "/en", permanent: false },
      // Locale-less links such as /sarees or /product/x.
      { source: `/:section(${sections})/:rest*`, destination: "/en/:section/:rest*", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/demo/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
