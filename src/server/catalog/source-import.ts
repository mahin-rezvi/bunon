import "server-only";

const SOURCE_HOSTS = ["shodagor.com", "sbcollectionsbd.com", "sajobangalirasajo.com"];
const MAX_HTML_BYTES = 1_500_000;

export type SourceProductPreview = {
  url: string;
  title: string;
  description: string;
  imageUrl: string | null;
  price: string | null;
  currency: string | null;
};

function isSupportedSource(input: URL) {
  return input.protocol === "https:" && (!input.port || input.port === "443") &&
    SOURCE_HOSTS.some((host) => input.hostname === host || input.hostname.endsWith(`.${host}`));
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_m, n: string) => decodeCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n: string) => decodeCodePoint(parseInt(n, 16)));
}

function decodeCodePoint(code: number) {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
}

function getAttributes(tag: string) {
  const attrs = new Map<string, string>();
  const re = /([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  for (const m of tag.matchAll(re)) attrs.set(m[1]!.toLowerCase(), decodeEntities(m[2] ?? m[3] ?? m[4] ?? ""));
  return attrs;
}

function meta(html: string, ...keys: string[]) {
  for (const tag of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = getAttributes(tag[0]);
    const key = (attrs.get("property") ?? attrs.get("name") ?? "").toLowerCase();
    if (keys.includes(key)) return attrs.get("content")?.trim() ?? "";
  }
  return "";
}

function pageTitle(html: string) {
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  return decodeEntities(title.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

async function readLimited(response: Response) {
  const contentLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_HTML_BYTES) throw new Error("That product page is too large to import.");
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let output = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_HTML_BYTES) {
      await reader.cancel();
      throw new Error("That product page is too large to import.");
    }
    output += decoder.decode(value, { stream: true });
  }
  return output + decoder.decode();
}

function productPrice(html: string) {
  const fromMeta = meta(html, "product:price:amount", "og:price:amount");
  if (fromMeta && /^\d+(?:[.,]\d{1,2})?$/.test(fromMeta)) return fromMeta.replace(",", ".");
  const jsonLd = html.match(/"price"\s*:\s*"?(\d+(?:\.\d{1,2})?)"?/i)?.[1];
  return jsonLd ?? null;
}

export async function fetchSourceProduct(rawUrl: string): Promise<SourceProductPreview> {
  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    throw new Error("Enter a valid product page URL.");
  }
  if (!isSupportedSource(target)) throw new Error("Use a product page from Shodagor, SB Collections or Sajo Bangalira Sajo.");
  if (target.username || target.password) throw new Error("Product page URLs cannot include login details.");

  let response: Response | undefined;
  for (let redirects = 0; redirects <= 3; redirects += 1) {
    response = await fetch(target, {
      headers: { "User-Agent": "BunonProductImport/1.0 (+admin product metadata preview)", Accept: "text/html,application/xhtml+xml" },
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status < 300 || response.status >= 400) break;
    const location = response.headers.get("location");
    if (!location || redirects === 3) throw new Error("The product page redirected too many times.");
    target = new URL(location, target);
    if (!isSupportedSource(target)) throw new Error("The product page redirected outside the supported supplier sites.");
  }
  if (!response?.ok) throw new Error(`Could not read that page (HTTP ${response?.status ?? "unknown"}).`);
  const type = response.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("text/html")) throw new Error("That URL did not return a product web page.");

  const html = await readLimited(response);
  const title = meta(html, "og:title", "twitter:title") || pageTitle(html);
  if (!title) throw new Error("Could not find a product name on that page.");
  const description = meta(html, "og:description", "description", "twitter:description").slice(0, 1800);
  const image = meta(html, "og:image", "twitter:image");
  let imageUrl: string | null = null;
  if (image) {
    try {
      const parsed = new URL(image, target);
      if (parsed.protocol === "https:") imageUrl = parsed.toString();
    } catch {
      imageUrl = null;
    }
  }

  target.hash = "";
  return {
    url: target.toString(), title: title.slice(0, 180), description, imageUrl, price: productPrice(html),
    currency: meta(html, "product:price:currency", "og:price:currency") || null,
  };
}
