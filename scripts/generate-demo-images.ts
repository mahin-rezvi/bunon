/**
 * Generates original, clearly-demo textile artwork for the sample catalog.
 * No third-party or competitor imagery is used. Output: public/demo/**.webp
 *
 *   npm run images:demo
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { DEMO_CATEGORIES, DEMO_PRODUCTS, type DemoProduct } from "../prisma/demo-catalog";

const OUT = path.join(process.cwd(), "public", "demo");

type Palette = [body: string, motif: string, border: string];

// ─── Pattern library (one per weave) ──────────────────────────────────────

function patternDefs(id: string, weave: string, [body, motif, border]: Palette, scale = 1, check = false): string {
  const s = (n: number) => +(n * scale).toFixed(2);
  switch (weave) {
    case "jamdani": {
      const t = s(120);
      const flower = (cx: number, cy: number, r: number) =>
        `<g transform="translate(${s(cx)} ${s(cy)})" fill="${motif}">
          <path d="M0 ${-s(r)} L${s(r * 0.38)} 0 L0 ${s(r)} L${-s(r * 0.38)} 0Z"/>
          <path d="M${-s(r)} 0 L0 ${s(r * 0.38)} L${s(r)} 0 L0 ${-s(r * 0.38)}Z" opacity=".85"/>
          <circle r="${s(r * 0.18)}" fill="${body}"/></g>`;
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse">
        <rect width="${t}" height="${t}" fill="${body}"/>${flower(30, 30, 13)}${flower(90, 90, 13)}
        <circle cx="${s(90)}" cy="${s(30)}" r="${s(2.2)}" fill="${motif}" opacity=".7"/><circle cx="${s(30)}" cy="${s(90)}" r="${s(2.2)}" fill="${motif}" opacity=".7"/></pattern>
      <pattern id="${id}-b" width="${s(48)}" height="${s(40)}" patternUnits="userSpaceOnUse">
        <rect width="${s(48)}" height="${s(40)}" fill="${body}"/><path d="M0 ${s(40)} L${s(24)} ${s(6)} L${s(48)} ${s(40)}Z" fill="${motif}"/>
        <path d="M${s(12)} ${s(40)} L${s(24)} ${s(22)} L${s(36)} ${s(40)}Z" fill="${border}"/></pattern>`;
    }
    case "tangail": {
      const t = s(64);
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse">
        <rect width="${t}" height="${t}" fill="${body}"/><circle cx="${s(16)}" cy="${s(16)}" r="${s(3.4)}" fill="${motif}"/>
        <circle cx="${s(48)}" cy="${s(48)}" r="${s(3.4)}" fill="${motif}"/><path d="M0 ${s(32)}H${t}" stroke="${motif}" stroke-opacity=".08" stroke-width="${s(1)}"/></pattern>
      <pattern id="${id}-b" width="${s(40)}" height="${s(200)}" patternUnits="userSpaceOnUse">
        <rect width="${s(40)}" height="${s(200)}" fill="${border}"/><rect x="${s(6)}" width="${s(3)}" height="${s(200)}" fill="${motif}"/>
        <rect x="${s(18)}" width="${s(8)}" height="${s(200)}" fill="${body}" opacity=".35"/><rect x="${s(31)}" width="${s(2)}" height="${s(200)}" fill="${motif}"/></pattern>`;
    }
    case "katan": {
      const t = s(84);
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse">
        <rect width="${t}" height="${t}" fill="${body}"/>
        <path d="M0 ${s(42)} L${s(42)} 0 L${t} ${s(42)} L${s(42)} ${t}Z" fill="none" stroke="${motif}" stroke-width="${s(2.2)}" opacity=".9"/>
        <path d="M${s(42)} ${s(24)} C${s(56)} ${s(30)} ${s(56)} ${s(54)} ${s(42)} ${s(60)} C${s(28)} ${s(54)} ${s(28)} ${s(30)} ${s(42)} ${s(24)}Z" fill="${motif}"/>
        <circle cx="0" cy="0" r="${s(6)}" fill="${motif}"/><circle cx="${t}" cy="0" r="${s(6)}" fill="${motif}"/>
        <circle cx="0" cy="${t}" r="${s(6)}" fill="${motif}"/><circle cx="${t}" cy="${t}" r="${s(6)}" fill="${motif}"/></pattern>
      <pattern id="${id}-b" width="${s(60)}" height="${s(60)}" patternUnits="userSpaceOnUse">
        <rect width="${s(60)}" height="${s(60)}" fill="${motif}"/><path d="M${s(30)} ${s(6)} L${s(54)} ${s(30)} L${s(30)} ${s(54)} L${s(6)} ${s(30)}Z" fill="${body}"/>
        <circle cx="${s(30)}" cy="${s(30)}" r="${s(8)}" fill="${motif}"/></pattern>`;
    }
    case "block-print": {
      const t = s(150);
      const petals = Array.from({ length: 6 }, (_, i) => {
        const a = (i * Math.PI) / 3;
        return `<ellipse cx="${s(Math.cos(a) * 18)}" cy="${s(Math.sin(a) * 18)}" rx="${s(12)}" ry="${s(7)}" transform="rotate(${(i * 60).toFixed(0)} ${s(Math.cos(a) * 18)} ${s(Math.sin(a) * 18)})"/>`;
      }).join("");
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse">
        <rect width="${t}" height="${t}" fill="${body}"/>
        <g transform="translate(${s(40)} ${s(40)})" fill="${motif}" opacity=".88">${petals}<circle r="${s(7)}" fill="${border}"/></g>
        <g transform="translate(${s(115)} ${s(115)}) rotate(15)" fill="${motif}" opacity=".8">${petals}<circle r="${s(7)}" fill="${border}"/></g>
        <path d="M${s(110)} ${s(30)} q${s(10)} ${s(-10)} ${s(20)} 0 q${s(-10)} ${s(10)} ${s(-20)} 0" fill="${border}" opacity=".8"/></pattern>
      <pattern id="${id}-b" width="${s(60)}" height="${s(60)}" patternUnits="userSpaceOnUse">
        <rect width="${s(60)}" height="${s(60)}" fill="${motif}"/><circle cx="${s(30)}" cy="${s(30)}" r="${s(10)}" fill="${body}"/></pattern>`;
    }
    case "hand-embroidery": {
      const t = s(160);
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse">
        <rect width="${t}" height="${t}" fill="${body}"/>
        <path d="M${s(20)} ${s(120)} C${s(50)} ${s(60)} ${s(90)} ${s(60)} ${s(120)} ${s(20)}" fill="none" stroke="${motif}" stroke-width="${s(2.4)}" stroke-dasharray="${s(7)} ${s(5)}"/>
        <path d="M${s(60)} ${s(92)} q${s(18)} ${s(-30)} ${s(40)} ${s(-22)} q${s(-6)} ${s(28)} ${s(-40)} ${s(22)}" fill="none" stroke="${border}" stroke-width="${s(2.4)}" stroke-dasharray="${s(5)} ${s(4)}"/>
        <circle cx="${s(130)}" cy="${s(130)}" r="${s(10)}" fill="none" stroke="#E0B43A" stroke-width="${s(2.4)}" stroke-dasharray="${s(4)} ${s(4)}"/></pattern>
      <pattern id="${id}-b" width="${s(40)}" height="${s(40)}" patternUnits="userSpaceOnUse">
        <rect width="${s(40)}" height="${s(40)}" fill="${body}"/><path d="M0 ${s(20)}H${s(40)}" stroke="${motif}" stroke-width="${s(3)}" stroke-dasharray="${s(6)} ${s(4)}"/>
        <path d="M0 ${s(8)}H${s(40)}M0 ${s(32)}H${s(40)}" stroke="${border}" stroke-width="${s(2)}" stroke-dasharray="${s(4)} ${s(4)}"/></pattern>`;
    }
    default: {
      // Plain handloom: fine weave lines, optional check.
      const t = s(check ? 70 : 12);
      const checkLines = check
        ? `<path d="M${s(10)} 0V${t}M${s(16)} 0V${t}M0 ${s(10)}H${t}M0 ${s(16)}H${t}" stroke="${motif}" stroke-width="${s(2)}" opacity=".9"/>
           <path d="M${s(45)} 0V${t}M0 ${s(45)}H${t}" stroke="${border}" stroke-width="${s(4)}" opacity=".6"/>`
        : `<path d="M0 ${s(6)}H${t}" stroke="${motif}" stroke-opacity=".18" stroke-width="${s(1)}"/>`;
      return `<pattern id="${id}" width="${t}" height="${t}" patternUnits="userSpaceOnUse"><rect width="${t}" height="${t}" fill="${body}"/>${checkLines}</pattern>
      <pattern id="${id}-b" width="${s(30)}" height="${s(30)}" patternUnits="userSpaceOnUse">
        <rect width="${s(30)}" height="${s(30)}" fill="${border}"/><rect x="${s(10)}" width="${s(4)}" height="${s(30)}" fill="${motif}" opacity=".7"/></pattern>`;
    }
  }
}

const grain = (id: string, opacity = 0.16, freq = 0.85) => `
  <filter id="${id}" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${opacity} 0"/>
  </filter>`;

const isCheck = (p: DemoProduct) => p.slug.includes("check");

/** Folded flat-lay: four stacked fold panels, border on the right, pallu on the last fold. */
function foldedSaree(p: DemoProduct, palette: Palette, x: number, y: number, w: number, h: number, idPrefix: string, scale = 1) {
  const folds = 4;
  const fh = h / folds;
  const borderW = w * 0.13;
  const sheer = p.transparency === "sheer";
  const panels = Array.from({ length: folds }, (_, i) => {
    const py = y + i * fh;
    const isPallu = i === folds - 1;
    return `<g>
      <rect x="${x}" y="${py}" width="${w}" height="${fh}" fill="url(#${idPrefix}${isPallu ? "-pallu" : ""})" ${sheer ? 'opacity=".9"' : ""}/>
      <rect x="${x + w - borderW}" y="${py}" width="${borderW}" height="${fh}" fill="url(#${idPrefix}-b)"/>
      ${isPallu ? `<rect x="${x}" y="${py + fh * 0.12}" width="${w - borderW}" height="${fh * 0.05}" fill="${palette[2]}" opacity=".85"/><rect x="${x}" y="${py + fh * 0.2}" width="${w - borderW}" height="${fh * 0.015}" fill="${palette[1]}"/>` : ""}
      <rect x="${x}" y="${py}" width="${w}" height="${fh}" fill="url(#fold)"/>
    </g>`;
  }).join("");
  return `<defs>${patternDefs(idPrefix, p.weave, palette, scale, isCheck(p))}${patternDefs(`${idPrefix}-pallu`, p.weave, palette, scale * 0.7, isCheck(p))}</defs>
    <rect x="${x + 18}" y="${y + 26}" width="${w}" height="${h}" fill="#3a2a20" opacity=".22" filter="url(#soft)"/>
    ${panels}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" filter="url(#grain)" fill="#000" opacity=".9"/>`;
}

const commonDefs = `
  <defs>
    <linearGradient id="fold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".92" stop-color="#000" stop-opacity=".10"/><stop offset="1" stop-color="#000" stop-opacity=".22"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".16"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="22"/></filter>
    ${grain("grain")}
    ${grain("grain-bg", 0.1, 0.6)}
  </defs>`;

function background(w: number, h: number, tone = "#EDE5D8") {
  return `<rect width="${w}" height="${h}" fill="${tone}"/><rect width="${w}" height="${h}" filter="url(#grain-bg)"/>
    <rect width="${w}" height="${h}" fill="url(#sheen)" opacity=".6"/>`;
}

function mainImage(p: DemoProduct, palette: Palette) {
  const W = 1200, H = 1500;
  const sheen = p.fabric.includes("silk") || p.weave === "katan" ? `<rect x="170" y="180" width="860" height="1100" fill="url(#sheen)"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${commonDefs}
    ${background(W, H)}
    ${foldedSaree(p, palette, 170, 180, 860, 1100, "m")}
    ${sheen}
    <path d="M170 1280 L170 1420 L520 1280Z" fill="url(#m-b)" opacity=".95"/>
  </svg>`;
}

function detailImage(p: DemoProduct, palette: Palette) {
  const S = 1200;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${commonDefs}
    <defs>${patternDefs("d", p.weave, palette, 3.2, isCheck(p))}</defs>
    <rect width="${S}" height="${S}" fill="url(#d)"/>
    <g transform="rotate(-8 600 600)"><rect x="-200" y="860" width="1700" height="260" fill="url(#d-b)"/></g>
    ${p.fabric.includes("silk") ? `<rect width="${S}" height="${S}" fill="url(#sheen)"/>` : ""}
    <rect width="${S}" height="${S}" filter="url(#grain)"/>
  </svg>`;
}

function borderImage(p: DemoProduct, palette: Palette) {
  const S = 1200;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${commonDefs}
    <defs>${patternDefs("bp", p.weave, palette, 2.2, isCheck(p))}</defs>
    <rect width="${S}" height="${S}" fill="url(#bp)"/>
    <rect x="760" width="440" height="${S}" fill="url(#bp-b)"/>
    <rect x="0" y="120" width="760" height="70" fill="${palette[2]}" opacity=".85"/>
    <rect x="0" y="215" width="760" height="18" fill="${palette[1]}"/>
    <rect width="${S}" height="${S}" fill="url(#fold)" opacity=".5"/>
    <rect width="${S}" height="${S}" filter="url(#grain)"/>
  </svg>`;
}

function textureImage(p: DemoProduct, palette: Palette) {
  const S = 1024;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${commonDefs}
    <defs>${patternDefs("t", p.weave, palette, 1.4, isCheck(p))}</defs>
    <rect width="${S}" height="${S}" fill="url(#t)"/>
    <rect x="${S - 150}" width="150" height="${S}" fill="url(#t-b)"/>
    <rect width="${S}" height="${S}" filter="url(#grain)"/>
  </svg>`;
}

function heroImage(w: number, h: number) {
  const pick = (slug: string) => DEMO_PRODUCTS.find((p) => p.slug === slug)!;
  const a = pick("shondha-tara-half-silk-jamdani");
  const b = pick("benoti-katan-bridal-red");
  const c = pick("tangail-shital-cotton-sage");
  const wide = w > h;
  const unit = wide ? h : w;
  const stacks = wide
    ? [
        { p: c, x: w * 0.45, y: h * 0.18, sw: unit * 0.46, sh: unit * 0.62 },
        { p: b, x: w * 0.565, y: h * 0.26, sw: unit * 0.46, sh: unit * 0.62 },
        { p: a, x: w * 0.68, y: h * 0.34, sw: unit * 0.46, sh: unit * 0.56 },
      ]
    : [
        { p: c, x: w * 0.1, y: h * 0.05, sw: w * 0.48, sh: h * 0.3 },
        { p: b, x: w * 0.27, y: h * 0.1, sw: w * 0.48, sh: h * 0.3 },
        { p: a, x: w * 0.44, y: h * 0.15, sw: w * 0.48, sh: h * 0.28 },
      ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${commonDefs}
    <defs><radialGradient id="glow" cx=".7" cy=".45" r=".7"><stop offset="0" stop-color="#F8F2E7"/><stop offset="1" stop-color="#E3D7C4"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#glow)"/><rect width="${w}" height="${h}" filter="url(#grain-bg)"/>
    <g stroke="#C49B65" stroke-opacity=".45" fill="none" stroke-width="1.2">
      <circle cx="${w * (wide ? 0.72 : 0.62)}" cy="${h * (wide ? 0.52 : 0.28)}" r="${unit * 0.42}"/>
      <circle cx="${w * (wide ? 0.72 : 0.62)}" cy="${h * (wide ? 0.52 : 0.28)}" r="${unit * 0.47}" stroke-dasharray="2 9"/>
    </g>
    ${stacks.map((s, i) => foldedSaree(s.p, s.p.variants[0]!.palette, s.x, s.y, s.sw, s.sh, `h${i}`, 0.7)).join("")}
  </svg>`;
}

function categoryImage(p: DemoProduct) {
  const W = 800, H = 1000;
  const pal = p.variants[0]!.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${commonDefs}
    ${background(W, H, "#E9E0D1")}
    <g transform="rotate(-6 400 500)">${foldedSaree(p, pal, 120, 130, 560, 760, "c", 0.9)}</g>
  </svg>`;
}

function coverImage(p: DemoProduct, w = 1200, h = 750) {
  const pal = p.variants[0]!.palette;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${commonDefs}
    <defs>${patternDefs("cv", p.weave, pal, 2, isCheck(p))}</defs>
    <rect width="${w}" height="${h}" fill="url(#cv)"/>
    <rect x="0" y="${h * 0.72}" width="${w}" height="${h * 0.12}" fill="url(#cv-b)"/>
    <rect width="${w}" height="${h}" fill="url(#fold)" opacity=".6"/><rect width="${w}" height="${h}" filter="url(#grain)"/>
  </svg>`;
}

async function render(svg: string, file: string, quality = 82) {
  const out = path.join(OUT, file);
  await mkdir(path.dirname(out), { recursive: true });
  const buf = await sharp(Buffer.from(svg), { density: 72 }).webp({ quality, effort: 5 }).toBuffer();
  await writeFile(out, buf);
  return buf.length;
}

async function main() {
  let bytes = 0;
  let count = 0;
  const track = async (p: Promise<number>) => {
    bytes += await p;
    count++;
  };

  for (const p of DEMO_PRODUCTS) {
    for (const [i, v] of p.variants.entries()) {
      await track(render(mainImage(p, v.palette), `products/${p.slug}/main-${i}.webp`));
    }
    const pal = p.variants[0]!.palette;
    await track(render(detailImage(p, pal), `products/${p.slug}/detail.webp`));
    await track(render(borderImage(p, pal), `products/${p.slug}/border.webp`));
    await track(render(textureImage(p, pal), `products/${p.slug}/texture.webp`, 80));
    process.stdout.write(".");
  }

  await track(render(heroImage(1920, 1080), "hero-wide.webp", 80));
  await track(render(heroImage(900, 1200), "hero-tall.webp", 80));

  const representative: Record<string, string> = {
    jamdani: "ruposhi-jamdani-ivory-gold", tangail: "tangail-lal-paar-white", silk: "nodi-silk-mustard",
    muslin: "kuasha-muslin-mist", cotton: "everyday-cotton-check-blue", katan: "rajkonna-katan-emerald",
    bridal: "benoti-katan-bridal-red", handloom: "tangail-shital-cotton-sage", festive: "durga-festive-half-silk",
    everyday: "shapla-block-print-cotton-pink",
  };
  for (const c of DEMO_CATEGORIES) {
    const p = DEMO_PRODUCTS.find((x) => x.slug === representative[c.slug])!;
    await track(render(categoryImage(p), `categories/${c.slug}.webp`));
  }

  const covers: Record<string, string> = {
    "how-to-style-a-jamdani-saree": "shondha-tara-half-silk-jamdani",
    "how-to-care-for-silk-sarees": "nodi-silk-mustard",
    "understanding-tangail-weaving": "tangail-shital-cotton-sage",
    "choosing-a-wedding-saree": "benoti-katan-bridal-red",
    "five-ways-to-drape-a-saree": "haater-kaaj-kantha-black",
    "winter-weave": "rajkonna-katan-emerald",
    "boishakh-edit": "tangail-lal-paar-white",
    "our-story": "meghla-half-silk-jamdani",
  };
  for (const [slug, productSlug] of Object.entries(covers)) {
    await track(render(coverImage(DEMO_PRODUCTS.find((x) => x.slug === productSlug)!), `covers/${slug}.webp`));
  }
  await track(render(coverImage(DEMO_PRODUCTS[0]!, 1200, 630), "og-default.webp"));

  console.log(`\nGenerated ${count} images (${(bytes / 1024 / 1024).toFixed(1)} MB) in public/demo`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
