/**
 * Idempotent demo seed:  npm run db:seed
 * Everything created here is DEMONSTRATION content (see prisma/demo-catalog.ts).
 */
import "dotenv/config";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { DEMO_CATEGORIES, DEMO_PRODUCTS, careFor } from "./demo-catalog";
import { DEMO_ARTICLES } from "./demo-articles";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function hashPassword(password: string) {
  const N = 2 ** 15, r = 8, p = 1;
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize("NFKC"), salt, 64, { N, r, p, maxmem: 256 * N * r });
  return ["scrypt", N, r, p, salt.toString("base64"), key.toString("base64")].join("$");
}

const DAY = 86_400_000;

async function main() {
  // ── Delivery zones (demo fees — set your courier's real rates in the admin) ──
  const zones = [
    { code: "DHAKA", nameEn: "Inside Dhaka district", nameBn: "ঢাকা জেলার ভেতরে", feeMinor: 8000, etaMinDays: 1, etaMaxDays: 2, districts: ["Dhaka"], isDefault: false, sortOrder: 0 },
    { code: "DHAKA_SUBURBS", nameEn: "Dhaka suburbs", nameBn: "ঢাকার আশপাশ", feeMinor: 12000, etaMinDays: 2, etaMaxDays: 3, districts: ["Gazipur", "Narayanganj", "Munshiganj", "Manikganj", "Narsingdi"], isDefault: false, sortOrder: 1 },
    { code: "NATIONWIDE", nameEn: "Rest of Bangladesh", nameBn: "সারা বাংলাদেশ", feeMinor: 15000, etaMinDays: 3, etaMaxDays: 5, districts: [], isDefault: true, sortOrder: 2 },
  ];
  for (const z of zones) {
    await db.shippingZone.upsert({ where: { code: z.code }, create: { ...z, freeOverMinor: 1_000_000 }, update: { ...z, freeOverMinor: 1_000_000 } });
  }

  // ── Categories ──
  const categoryIds = new Map<string, string>();
  for (const [i, c] of DEMO_CATEGORIES.entries()) {
    const data = {
      nameEn: c.nameEn, nameBn: c.nameBn, descriptionEn: c.descEn, descriptionBn: c.descBn,
      imageUrl: `/demo/categories/${c.slug}.webp`, sortOrder: i, isActive: true, showOnHome: true,
    };
    const row = await db.category.upsert({ where: { slug: c.slug }, create: { slug: c.slug, ...data }, update: data });
    categoryIds.set(c.slug, row.id);
  }

  // ── Products ──
  const productIds = new Map<string, string>();
  for (const p of DEMO_PRODUCTS) {
    const care = careFor(p);
    const minPrice = Math.min(...p.variants.map((v) => v.priceTaka)) * 100;
    const base = {
      sku: p.sku, status: "PUBLISHED" as const, fabric: p.fabric, weave: p.weave, origin: null, originVerified: false,
      lengthCm: p.lengthCm, widthCm: p.widthCm, blousePieceIncluded: p.blousePieceIncluded, blouseLengthCm: p.blouseLengthCm ?? null,
      weightGrams: p.weightGrams, transparency: p.transparency, occasions: p.occasions, isFeatured: !!p.isFeatured,
      isHandloom: p.isHandloom, salesCount: p.salesCount, minPriceMinor: minPrice, publishedAt: new Date(Date.now() - p.daysAgo * DAY),
    };
    const product = await db.product.upsert({ where: { slug: p.slug }, create: { slug: p.slug, ...base }, update: base });
    productIds.set(p.slug, product.id);

    for (const [locale, t] of [
      ["en", { name: p.nameEn, shortDescription: p.shortEn, description: p.descEn, careInstructions: care.en, styling: p.stylingEn }],
      ["bn", { name: p.nameBn, shortDescription: p.shortBn, description: p.descBn, careInstructions: care.bn, styling: p.stylingBn }],
    ] as const) {
      await db.productTranslation.upsert({
        where: { productId_locale: { productId: product.id, locale } },
        create: { productId: product.id, locale, ...t },
        update: t,
      });
    }

    const variantIds: string[] = [];
    for (const [i, v] of p.variants.entries()) {
      const data = {
        productId: product.id, colorNameEn: v.colorNameEn, colorNameBn: v.colorNameBn, colorHex: v.palette[0],
        colorFamily: v.colorFamily, priceMinor: v.priceTaka * 100, compareAtMinor: v.compareAtTaka ? v.compareAtTaka * 100 : null,
        stock: v.stock, position: i, isActive: true,
      };
      const row = await db.productVariant.upsert({ where: { sku: v.sku }, create: { sku: v.sku, ...data }, update: data });
      variantIds.push(row.id);
    }

    await db.productImage.deleteMany({ where: { productId: product.id } });
    const dir = `/demo/products/${p.slug}`;
    const alt = (en: string, bn: string) => ({ altEn: `${p.nameEn} — ${en} (demo artwork)`, altBn: `${p.nameBn} — ${bn} (ডেমো আর্টওয়ার্ক)` });
    await db.productImage.createMany({
      data: [
        ...p.variants.map((v, i) => ({
          productId: product.id, variantId: variantIds[i]!, url: `${dir}/main-${i}.webp`, width: 1200, height: 1500,
          kind: "GALLERY" as const, position: i === 0 ? 0 : 10 + i, ...alt(`folded, ${v.colorNameEn}`, `ভাঁজ করা, ${v.colorNameBn}`),
        })),
        { productId: product.id, url: `${dir}/detail.webp`, width: 1200, height: 1200, kind: "DETAIL" as const, position: 1, ...alt("weave close-up", "বুননের কাছ থেকে") },
        { productId: product.id, url: `${dir}/border.webp`, width: 1200, height: 1200, kind: "BORDER" as const, position: 2, ...alt("border and pallu", "পাড় ও আঁচল") },
        { productId: product.id, url: `${dir}/texture.webp`, width: 1024, height: 1024, kind: "TEXTURE" as const, position: 99, ...alt("fabric texture", "কাপড়ের টেক্সচার") },
      ],
    });

    await db.productCategory.deleteMany({ where: { productId: product.id } });
    const cats = DEMO_CATEGORIES.filter((c) => c.rule(p)).map((c) => ({ productId: product.id, categoryId: categoryIds.get(c.slug)! }));
    if (cats.length) await db.productCategory.createMany({ data: cats });
  }

  // ── Editorial collections ──
  const collections = [
    {
      slug: "winter-weave", titleEn: "The Winter Weave", titleBn: "শীতের বুনন", isFeatured: true, sortOrder: 0,
      subtitleEn: "Deep jewel tones and rich textures for wedding season.", subtitleBn: "বিয়ের মৌসুমের জন্য গাঢ় রত্নরং আর ভরাট বুনন।",
      storyEn: "Winter is wedding season in Bangladesh. This demo edit gathers katan, half-silk Jamdani and deep-toned Tangail sarees with the warmth and weight the season calls for.",
      storyBn: "বাংলাদেশে শীত মানেই বিয়ের মৌসুম। এই ডেমো সংগ্রহে আছে কাতান, হাফ সিল্ক জামদানি আর গাঢ় রঙের টাঙ্গাইল — মৌসুমের উষ্ণতা ও ভার নিয়ে।",
      heroImage: "/demo/covers/winter-weave.webp",
      products: ["benoti-katan-bridal-red", "rajkonna-katan-emerald", "shondha-tara-half-silk-jamdani", "tangail-half-silk-kokila", "meghla-half-silk-jamdani"],
    },
    {
      slug: "boishakh-edit", titleEn: "The Boishakh Edit", titleBn: "বৈশাখী সংগ্রহ", isFeatured: false, sortOrder: 1,
      subtitleEn: "Red, white and everything in between.", subtitleBn: "লাল, সাদা আর তার মাঝের সব রং।",
      storyEn: "Pohela Boishakh, the Bengali New Year, is celebrated in red and white. A demo edit of light cottons and block prints for long, warm days outdoors.",
      storyBn: "পহেলা বৈশাখ, বাংলা নববর্ষ, উদযাপিত হয় লাল-সাদায়। বাইরে কাটানো লম্বা, উষ্ণ দিনের জন্য হালকা সুতি ও ব্লক প্রিন্টের ডেমো সংগ্রহ।",
      heroImage: "/demo/covers/boishakh-edit.webp",
      products: ["tangail-lal-paar-white", "shapla-block-print-cotton-pink", "haater-kaaj-kantha-black", "tangail-shital-cotton-sage"],
    },
  ];
  for (const c of collections) {
    const { products, ...data } = c;
    const row = await db.collection.upsert({ where: { slug: c.slug }, create: data, update: data });
    await db.productCollection.deleteMany({ where: { collectionId: row.id } });
    await db.productCollection.createMany({
      data: products.map((slug, position) => ({ collectionId: row.id, productId: productIds.get(slug)!, position })),
    });
  }

  // ── Coupons (demo) ──
  const coupons = [
    { code: "WELCOME10", description: "10% off first orders over ৳3,000 (max ৳1,500)", type: "PERCENT" as const, value: 10, minSubtotalMinor: 300_000, maxDiscountMinor: 150_000, perCustomerLimit: 1 },
    { code: "FREESHIP", description: "Free delivery over ৳2,000", type: "FREE_SHIPPING" as const, value: 0, minSubtotalMinor: 200_000, maxDiscountMinor: null, perCustomerLimit: null },
    { code: "BOISHAKH500", description: "৳500 off orders over ৳5,000 (first 100 uses)", type: "FIXED" as const, value: 50_000, minSubtotalMinor: 500_000, maxDiscountMinor: null, perCustomerLimit: 1, usageLimit: 100 },
  ];
  for (const c of coupons) {
    await db.coupon.upsert({ where: { code: c.code }, create: c, update: c });
  }

  // ── Home banner ──
  const banner = {
    placement: "home-hero", eyebrowEn: "The Winter Weave · Demo collection", eyebrowBn: "শীতের বুনন · ডেমো কালেকশন",
    titleEn: "Woven slowly. Worn for a lifetime.", titleBn: "ধীরে বোনা, আজীবন পরার জন্য।",
    subtitleEn: "Jamdani, Tangail and silk sarees, with every measurement, care note and delivery cost shown upfront.",
    subtitleBn: "জামদানি, টাঙ্গাইল ও সিল্ক শাড়ি — মাপ, যত্নের নিয়ম আর ডেলিভারি খরচ সব আগেই দেখানো।",
    ctaEn: "Shop sarees", ctaBn: "শাড়ি দেখুন", href: "/sarees", imageUrl: "/demo/hero-wide.webp",
    imageAltEn: "Three folded handloom sarees in sage, red and maroon (demo artwork)",
    imageAltBn: "সেজ, লাল ও মেরুন রঙের তিনটি ভাঁজ করা তাঁতের শাড়ি (ডেমো আর্টওয়ার্ক)",
    isActive: true, position: 0,
  };
  const existingBanner = await db.banner.findFirst({ where: { placement: "home-hero" } });
  if (existingBanner) await db.banner.update({ where: { id: existingBanner.id }, data: banner });
  else await db.banner.create({ data: banner });

  // ── Journal ──
  for (const [i, a] of DEMO_ARTICLES.entries()) {
    const data = { ...a, status: "PUBLISHED" as const, coverImage: `/demo/covers/${a.slug}.webp`, publishedAt: new Date(Date.now() - (i + 1) * 9 * DAY) };
    await db.article.upsert({ where: { slug: a.slug }, create: data, update: data });
  }

  // ── First admin ──
  const email = process.env.ADMIN_EMAIL?.toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password && password.length >= 10) {
    const existing = await db.user.findUnique({ where: { email } });
    if (!existing) {
      await db.user.create({ data: { email, name: "Store Admin", role: "ADMIN", passwordHash: await hashPassword(password) } });
      console.log(`Created admin ${email}`);
    } else if (existing.role !== "ADMIN") {
      await db.user.update({ where: { email }, data: { role: "ADMIN" } });
    }
  } else {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD (10+ chars) not set — no admin created.");
  }

  console.log(`Seeded ${DEMO_PRODUCTS.length} demo products, ${DEMO_CATEGORIES.length} categories, ${collections.length} collections, ${DEMO_ARTICLES.length} articles.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
