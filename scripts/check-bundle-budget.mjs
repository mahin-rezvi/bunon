/**
 * Performance budget check against a running production build:
 *   npm run build && npm start   (in another terminal)
 *   npm run perf:budget
 *
 * Loads key pages in Chromium with a "budget Android + slow 4G" profile and measures
 * what is actually transferred (compressed bytes), plus LCP and CLS from the browser.
 * Exits non-zero when a budget is exceeded, so it can gate CI.
 */
import { chromium, devices } from "@playwright/test";

const BASE = process.env.PERF_BASE_URL ?? "http://localhost:3100";
const BUDGET = {
  jsKB: Number(process.env.BUDGET_JS_KB ?? 190), // compressed JS on first load
  lcpMs: Number(process.env.BUDGET_LCP_MS ?? 2500),
  cls: 0.1,
};
const PAGES = [
  { name: "home", path: "/en" },
  { name: "home (bn)", path: "/bn" },
  { name: "listing", path: "/en/sarees" },
  { name: "product", path: "/en/product/ruposhi-jamdani-ivory-gold", forbid: /three|FabricViewer3D/i },
  { name: "checkout (empty)", path: "/en/checkout" },
];

const browser = await chromium.launch();
let failed = false;
const rows = [];

for (const pg of PAGES) {
  const ctx = await browser.newContext({ ...devices["Moto G4"] ?? devices["Pixel 5"] });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  // Slow 4G-ish network + 4x CPU slowdown (approximates a budget Android phone).
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const scripts = [];
  page.on("requestfinished", async (req) => {
    if (req.resourceType() !== "script") return;
    const sizes = await req.sizes().catch(() => null);
    scripts.push({ url: req.url(), bytes: sizes?.responseBodySize ?? 0 });
  });

  await page.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__cls += e.value; })).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto(BASE + pg.path, { waitUntil: "networkidle", timeout: 120_000 });
  await page.waitForTimeout(1500);
  const { lcp, cls, ttfb } = await page.evaluate(() => ({
    lcp: window.__lcp,
    cls: window.__cls,
    ttfb: performance.getEntriesByType("navigation")[0]?.responseStart ?? 0,
  }));
  const jsKB = scripts.reduce((s, x) => s + x.bytes, 0) / 1024;
  const forbidden = pg.forbid ? scripts.filter((s) => pg.forbid.test(s.url)) : [];

  const problems = [];
  if (jsKB > BUDGET.jsKB) problems.push(`JS ${jsKB.toFixed(0)}KB > ${BUDGET.jsKB}KB`);
  if (lcp > BUDGET.lcpMs) problems.push(`LCP ${lcp.toFixed(0)}ms > ${BUDGET.lcpMs}ms`);
  if (cls > BUDGET.cls) problems.push(`CLS ${cls.toFixed(3)} > ${BUDGET.cls}`);
  if (forbidden.length) problems.push(`3D code loaded eagerly: ${forbidden.map((f) => f.url).join(", ")}`);
  if (problems.length) failed = true;
  rows.push({ page: pg.name, "JS (KB, compressed)": jsKB.toFixed(1), scripts: scripts.length, "TTFB (ms)": ttfb.toFixed(0), "LCP (ms)": lcp.toFixed(0), CLS: cls.toFixed(3), result: problems.length ? `FAIL: ${problems.join("; ")}` : "ok" });
  await ctx.close();
}

await browser.close();
console.table(rows);
console.log(`Profile: 1.6 Mbps / 150 ms RTT, 4x CPU slowdown. Budgets: JS ≤ ${BUDGET.jsKB}KB, LCP ≤ ${BUDGET.lcpMs}ms, CLS ≤ ${BUDGET.cls}`);
process.exit(failed ? 1 : 0);
