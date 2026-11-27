/**
 * DEMONSTRATION CATALOG — every product, price, stock level and description below is
 * sample content for development. Images are procedurally generated artwork
 * (scripts/generate-demo-images.ts), not photographs of real products.
 * Origins are deliberately left unverified; no artisan biographies are invented.
 */

export type DemoVariant = {
  sku: string;
  colorNameEn: string;
  colorNameBn: string;
  colorFamily: string;
  /** Palette for generated artwork: body, motif, border */
  palette: [string, string, string];
  priceTaka: number;
  compareAtTaka?: number;
  stock: number;
};

export type DemoProduct = {
  slug: string;
  sku: string;
  nameEn: string;
  nameBn: string;
  fabric: string;
  weave: string;
  occasions: string[];
  isHandloom: boolean;
  isFeatured?: boolean;
  lengthCm: number;
  widthCm: number;
  blousePieceIncluded: boolean;
  blouseLengthCm?: number;
  weightGrams: number;
  transparency: "opaque" | "semi-sheer" | "sheer";
  shortEn: string;
  shortBn: string;
  descEn: string;
  descBn: string;
  stylingEn: string;
  stylingBn: string;
  variants: DemoVariant[];
  daysAgo: number;
  salesCount: number;
};

const care = {
  cotton: {
    en: "Dry clean for the first wash. Afterwards, hand wash separately in cold water with mild detergent; do not wring. Dry in shade and iron on medium heat.",
    bn: "প্রথমবার ড্রাই ক্লিন করুন। এরপর ঠান্ডা পানিতে মৃদু ডিটারজেন্ট দিয়ে আলাদা করে হাতে ধুয়ে নিন; মোচড়াবেন না। ছায়ায় শুকিয়ে মাঝারি তাপে ইস্ত্রি করুন।",
  },
  silk: {
    en: "Dry clean only. Store folded in a muslin or cotton cloth, refold every few months to protect the zari, and keep away from direct sunlight and perfume.",
    bn: "শুধু ড্রাই ক্লিন। মসলিন বা সুতি কাপড়ে মুড়িয়ে রাখুন, জরি রক্ষায় কয়েক মাস পরপর ভাঁজ বদলান, সরাসরি রোদ ও পারফিউম থেকে দূরে রাখুন।",
  },
  jamdani: {
    en: "Dry clean only. Never machine wash or wring — the hand-inserted motifs can loosen. Store flat or loosely rolled, refolding occasionally.",
    bn: "শুধু ড্রাই ক্লিন। মেশিনে ধোয়া বা মোচড়ানো যাবে না — হাতে বোনা নকশা আলগা হতে পারে। সমান করে বা হালকা গুটিয়ে রাখুন, মাঝে মাঝে ভাঁজ বদলান।",
  },
  muslin: {
    en: "Dry clean only. Extremely fine yarn: handle gently, avoid hooks and rough jewellery, and store wrapped in soft cotton.",
    bn: "শুধু ড্রাই ক্লিন। অত্যন্ত মিহি সুতো: আলতো করে ব্যবহার করুন, হুক ও খসখসে গয়না এড়িয়ে চলুন, নরম সুতি কাপড়ে মুড়িয়ে রাখুন।",
  },
} as const;

export function careFor(p: Pick<DemoProduct, "fabric" | "weave">) {
  if (p.weave === "jamdani") return care.jamdani;
  if (p.fabric === "muslin") return care.muslin;
  if (p.fabric === "silk" || p.fabric === "katan-silk" || p.fabric === "half-silk") return care.silk;
  return care.cotton;
}

const STD = { lengthCm: 548, widthCm: 117 }; // ≈ 12 haat × 46 in

export const DEMO_PRODUCTS: DemoProduct[] = [
  {
    slug: "ruposhi-jamdani-ivory-gold", sku: "JMD-C-001", nameEn: "Ruposhi Jamdani", nameBn: "রূপসী জামদানি",
    fabric: "cotton", weave: "jamdani", occasions: ["eid", "formal", "gift"], isHandloom: true, isFeatured: true,
    ...STD, blousePieceIncluded: false, weightGrams: 380, transparency: "semi-sheer",
    shortEn: "Fine cotton Jamdani with scattered gold buti and a woven kalka border.",
    shortBn: "সোনালি বুটি ও বোনা কলকা পাড়সহ মিহি সুতির জামদানি।",
    descEn: "A light, airy cotton Jamdani in which each small buti motif is inserted by hand on the loom. The pallu carries a denser field of motifs, finished with a geometric border. Lightweight enough for warm afternoons, refined enough for a formal evening.",
    descBn: "হালকা, বাতাস চলাচলের উপযোগী সুতির জামদানি — প্রতিটি ছোট বুটি তাঁতে বসেই হাতে বোনা। আঁচলে ঘন নকশা, শেষে জ্যামিতিক পাড়। গরম দুপুরের জন্য হালকা, আবার আনুষ্ঠানিক সন্ধ্যার জন্যও মার্জিত।",
    stylingEn: "Pair with a gold or ivory blouse and pearl or oxidised silver jewellery. A loose open pallu shows the motifs best.",
    stylingBn: "সোনালি বা অফ-হোয়াইট ব্লাউজ, মুক্তা বা অক্সিডাইজড রুপার গয়নার সঙ্গে পরুন। খোলা আঁচলে নকশা সবচেয়ে সুন্দর দেখায়।",
    variants: [
      { sku: "JMD-C-001-IVG", colorNameEn: "Ivory & gold", colorNameBn: "অফ-হোয়াইট ও সোনালি", colorFamily: "white", palette: ["#EFE6D4", "#B8894A", "#8C5A2B"], priceTaka: 8500, stock: 4 },
      { sku: "JMD-C-001-BKG", colorNameEn: "Black & gold", colorNameBn: "কালো ও সোনালি", colorFamily: "black", palette: ["#1F1B1A", "#C49B65", "#8C5A2B"], priceTaka: 8900, stock: 2 },
    ],
    daysAgo: 2, salesCount: 41,
  },
  {
    slug: "shondha-tara-half-silk-jamdani", sku: "JMD-HS-002", nameEn: "Shondha Tara Half-silk Jamdani", nameBn: "সন্ধ্যাতারা হাফ সিল্ক জামদানি",
    fabric: "half-silk", weave: "jamdani", occasions: ["wedding", "eid", "formal"], isHandloom: true, isFeatured: true,
    ...STD, blousePieceIncluded: false, weightGrams: 450, transparency: "semi-sheer",
    shortEn: "Deep maroon half-silk Jamdani with star-like gold motifs.",
    shortBn: "তারার মতো সোনালি নকশায় গাঢ় মেরুন হাফ সিল্ক জামদানি।",
    descEn: "Half-silk blends a silk warp with a cotton weft, giving a soft sheen with the breathability of cotton. Star motifs are scattered across the body, gathering into a rich pallu.",
    descBn: "হাফ সিল্কে সিল্কের টানা আর সুতির পোড়েন মিশে তৈরি হয় নরম উজ্জ্বলতা, সঙ্গে সুতির আরাম। জমিনে ছড়ানো তারার নকশা আঁচলে এসে ঘন হয়েছে।",
    stylingEn: "A gold tissue blouse and kundan or gold-tone jewellery make it wedding-guest ready.",
    stylingBn: "সোনালি টিস্যু ব্লাউজ ও কুন্দন বা সোনালি গয়নায় বিয়ের দাওয়াতের জন্য প্রস্তুত।",
    variants: [
      { sku: "JMD-HS-002-MRN", colorNameEn: "Maroon", colorNameBn: "মেরুন", colorFamily: "maroon", palette: ["#541C30", "#D2A869", "#C49B65"], priceTaka: 14800, stock: 3 },
    ],
    daysAgo: 5, salesCount: 33,
  },
  {
    slug: "nakshi-phool-muslin-jamdani", sku: "JMD-M-003", nameEn: "Nakshi Phool Muslin Jamdani", nameBn: "নকশি ফুল মসলিন জামদানি",
    fabric: "muslin", weave: "jamdani", occasions: ["wedding", "formal", "gift"], isHandloom: true,
    ...STD, blousePieceIncluded: false, weightGrams: 260, transparency: "sheer",
    shortEn: "Sheer muslin Jamdani with white-on-white floral motifs.",
    shortBn: "সাদার ওপর সাদা ফুলের নকশায় স্বচ্ছ মসলিন জামদানি।",
    descEn: "A whisper-light muslin ground woven with tone-on-tone floral motifs that appear and disappear with the light. Sheer by nature — wear with a full-length petticoat.",
    descBn: "অতি হালকা মসলিনের জমিনে একই রঙের ফুলের নকশা, আলোয় যা কখনো স্পষ্ট, কখনো মিলিয়ে যায়। স্বভাবতই স্বচ্ছ — পূর্ণ দৈর্ঘ্যের পেটিকোটের সঙ্গে পরুন।",
    stylingEn: "Keep jewellery minimal — diamonds or pearls — and let the weave speak.",
    stylingBn: "গয়না রাখুন অল্প — হীরা বা মুক্তা — বুননকেই কথা বলতে দিন।",
    variants: [
      { sku: "JMD-M-003-WHT", colorNameEn: "White", colorNameBn: "সাদা", colorFamily: "white", palette: ["#F4F1EA", "#FFFFFF", "#D9D2C3"], priceTaka: 22000, stock: 1 },
    ],
    daysAgo: 12, salesCount: 12,
  },
  {
    slug: "tangail-shital-cotton-sage", sku: "TNG-C-004", nameEn: "Tangail Shital Cotton", nameBn: "টাঙ্গাইল শীতল সুতি",
    fabric: "cotton", weave: "tangail", occasions: ["everyday", "formal"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 480, transparency: "opaque",
    shortEn: "Soft sage cotton with a woven red-and-gold border.",
    shortBn: "লাল-সোনালি বোনা পাড়সহ নরম সেজ-সবুজ সুতি।",
    descEn: "An easy, everyday handloom cotton in a calm sage green. The woven border adds a festive line of red and gold without extra weight.",
    descBn: "শান্ত সেজ-সবুজ রঙের সহজ, প্রতিদিনের তাঁতের সুতি শাড়ি। বোনা পাড়ে লাল ও সোনালির রেখা, বাড়তি ওজন ছাড়াই উৎসবের ছোঁয়া।",
    stylingEn: "Wear with a red blouse for work or a white one for a fresh, minimal look.",
    stylingBn: "অফিসে লাল ব্লাউজ, আর ঝরঝরে ভাবের জন্য সাদা ব্লাউজের সঙ্গে পরুন।",
    variants: [
      { sku: "TNG-C-004-SGE", colorNameEn: "Sage", colorNameBn: "সেজ সবুজ", colorFamily: "green", palette: ["#8B9B7A", "#E9DFC9", "#A3202B"], priceTaka: 2450, stock: 14 },
    ],
    daysAgo: 1, salesCount: 58,
  },
  {
    slug: "tangail-lal-paar-white", sku: "TNG-C-005", nameEn: "Tangail Lal Paar", nameBn: "টাঙ্গাইল লাল পাড়",
    fabric: "cotton", weave: "tangail", occasions: ["boishakh", "puja", "everyday"], isHandloom: true, isFeatured: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 470, transparency: "opaque",
    shortEn: "The classic white saree with a bold red woven border.",
    shortBn: "চওড়া লাল বোনা পাড়ের চিরচেনা সাদা শাড়ি।",
    descEn: "White body, wide red border: the look most associated with Pohela Boishakh and Puja mornings. Woven in soft cotton that gets more comfortable with every wash.",
    descBn: "সাদা জমিন, চওড়া লাল পাড় — পহেলা বৈশাখ আর পূজার সকালের চেনা সাজ। নরম সুতিতে বোনা, প্রতিবার ধোয়ায় আরও আরামদায়ক।",
    stylingEn: "Red blouse, red-and-white glass bangles, a small red bindi and a flower in the hair.",
    stylingBn: "লাল ব্লাউজ, লাল-সাদা কাচের চুড়ি, ছোট লাল টিপ আর খোঁপায় ফুল।",
    variants: [
      { sku: "TNG-C-005-WRD", colorNameEn: "White & red", colorNameBn: "সাদা ও লাল", colorFamily: "white", palette: ["#F3EEE4", "#A3202B", "#A3202B"], priceTaka: 2250, stock: 22 },
    ],
    daysAgo: 20, salesCount: 96,
  },
  {
    slug: "tangail-half-silk-kokila", sku: "TNG-HS-006", nameEn: "Kokila Tangail Half Silk", nameBn: "কোকিলা টাঙ্গাইল হাফ সিল্ক",
    fabric: "half-silk", weave: "tangail", occasions: ["eid", "formal", "gift"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 520, transparency: "opaque",
    shortEn: "Peacock-blue half silk with a gold-thread border.",
    shortBn: "সোনালি সুতোর পাড়ে ময়ূরকণ্ঠী নীল হাফ সিল্ক।",
    descEn: "A gentle lustre from the silk warp, a woven gold-thread border and fine buti across the body. A reliable choice for Eid visits and evening events.",
    descBn: "সিল্কের টানায় মৃদু উজ্জ্বলতা, সোনালি সুতোর বোনা পাড় আর জমিনজুড়ে মিহি বুটি। ঈদের বেড়ানো ও সন্ধ্যার অনুষ্ঠানে ভরসার পছন্দ।",
    stylingEn: "Contrast with a mustard or magenta blouse.",
    stylingBn: "সরিষা-হলুদ বা ম্যাজেন্টা ব্লাউজে বৈপরীত্য আনুন।",
    variants: [
      { sku: "TNG-HS-006-PBL", colorNameEn: "Peacock blue", colorNameBn: "ময়ূরকণ্ঠী নীল", colorFamily: "blue", palette: ["#1F4E6B", "#C49B65", "#C49B65"], priceTaka: 4600, compareAtTaka: 5200, stock: 6 },
      { sku: "TNG-HS-006-MGT", colorNameEn: "Magenta", colorNameBn: "ম্যাজেন্টা", colorFamily: "pink", palette: ["#9E2A5E", "#C49B65", "#C49B65"], priceTaka: 4600, compareAtTaka: 5200, stock: 5 },
    ],
    daysAgo: 7, salesCount: 47,
  },
  {
    slug: "benoti-katan-bridal-red", sku: "KTN-S-007", nameEn: "Benoti Katan Bridal", nameBn: "বেনোটি কাতান ব্রাইডাল",
    fabric: "katan-silk", weave: "katan", occasions: ["wedding"], isHandloom: true, isFeatured: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 90, weightGrams: 850, transparency: "opaque",
    shortEn: "Bridal red katan with dense gold brocade and a heavy pallu.",
    shortBn: "ঘন সোনালি কারুকাজ ও ভারী আঁচলের লাল কাতান।",
    descEn: "Densely woven katan silk in traditional bridal red, with an all-over gold pattern, a broad brocade border and a fully worked pallu. It has real weight and structure, and drapes in crisp pleats.",
    descBn: "ঐতিহ্যবাহী বিয়ের লাল রঙে ঘন বুননের কাতান সিল্ক — পুরো জমিনে সোনালি নকশা, চওড়া কারুকাজের পাড় আর ভরাট আঁচল। ওজন ও গড়ন আছে, কুঁচি পড়ে টানটান।",
    stylingEn: "Choose a matching blouse from the included piece; add a gold choker and a red or gold dupatta-style veil.",
    stylingBn: "সঙ্গের ব্লাউজ পিস দিয়ে মিলিয়ে ব্লাউজ বানান; সোনার চোকার আর লাল বা সোনালি ঘোমটা যোগ করুন।",
    variants: [
      { sku: "KTN-S-007-RED", colorNameEn: "Bridal red", colorNameBn: "বিয়ের লাল", colorFamily: "red", palette: ["#8E1B22", "#D8AE63", "#D8AE63"], priceTaka: 28500, stock: 2 },
    ],
    daysAgo: 3, salesCount: 18,
  },
  {
    slug: "rajkonna-katan-emerald", sku: "KTN-S-008", nameEn: "Rajkonna Katan", nameBn: "রাজকন্যা কাতান",
    fabric: "katan-silk", weave: "katan", occasions: ["wedding", "eid", "formal"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 90, weightGrams: 780, transparency: "opaque",
    shortEn: "Emerald katan silk with a lattice of antique-gold motifs.",
    shortBn: "অ্যান্টিক সোনালি জালি নকশায় পান্না-সবুজ কাতান।",
    descEn: "A jewel-toned katan for receptions and holud-to-reception wardrobes. The antique-gold lattice keeps it rich without being loud.",
    descBn: "রিসেপশনের জন্য রত্নরঙা কাতান। অ্যান্টিক সোনালি জালি নকশা জমকালো, তবে উচ্চকিত নয়।",
    stylingEn: "Pair with polki or antique gold and a deep-red lip.",
    stylingBn: "পোলকি বা অ্যান্টিক সোনার গয়না আর গাঢ় লাল লিপস্টিকে মানাবে।",
    variants: [
      { sku: "KTN-S-008-EMR", colorNameEn: "Emerald", colorNameBn: "পান্না সবুজ", colorFamily: "green", palette: ["#1E4D3A", "#C49B65", "#C49B65"], priceTaka: 19900, stock: 3 },
    ],
    daysAgo: 9, salesCount: 21,
  },
  {
    slug: "nodi-silk-mustard", sku: "SLK-S-009", nameEn: "Nodi Silk", nameBn: "নদী সিল্ক",
    fabric: "silk", weave: "handloom", occasions: ["formal", "gift", "eid"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 560, transparency: "opaque",
    shortEn: "Plain-woven mustard silk with a slim contrast border.",
    shortBn: "সরু বিপরীত রঙের পাড়ে সাদামাটা বুননের সরিষা-হলুদ সিল্ক।",
    descEn: "Pure silk with a soft, fluid fall and a quiet sheen. Plain-woven so the colour does the work, edged with a slim maroon border.",
    descBn: "নরম, প্রবাহমান পড়নের খাঁটি সিল্ক, মৃদু উজ্জ্বলতা। সাদামাটা বুননে রংই মূল আকর্ষণ, পাশে সরু মেরুন পাড়।",
    stylingEn: "A maroon or bottle-green blouse and gold jhumkas.",
    stylingBn: "মেরুন বা বোতল-সবুজ ব্লাউজ আর সোনার ঝুমকা।",
    variants: [
      { sku: "SLK-S-009-MST", colorNameEn: "Mustard", colorNameBn: "সরিষা হলুদ", colorFamily: "yellow", palette: ["#C99A2E", "#E9C56A", "#541C30"], priceTaka: 9800, stock: 5 },
    ],
    daysAgo: 15, salesCount: 26,
  },
  {
    slug: "golpo-block-print-silk-indigo", sku: "SLK-BP-010", nameEn: "Golpo Block-print Silk", nameBn: "গল্প ব্লক প্রিন্ট সিল্ক",
    fabric: "silk", weave: "block-print", occasions: ["formal", "everyday", "gift"], isHandloom: false,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 420, transparency: "opaque",
    shortEn: "Indigo silk hand block-printed with a repeating flower motif.",
    shortBn: "ফুলের নকশায় হাতে ব্লক প্রিন্ট করা নীল সিল্ক।",
    descEn: "Each motif is stamped by hand with carved wooden blocks, so slight variations in alignment and depth are part of the character of the piece.",
    descBn: "খোদাই করা কাঠের ব্লক দিয়ে প্রতিটি নকশা হাতে ছাপানো, তাই সামান্য অসমতা এর বৈশিষ্ট্যেরই অংশ।",
    stylingEn: "White or ivory blouse, silver jewellery, flat kolhapuris.",
    stylingBn: "সাদা বা অফ-হোয়াইট ব্লাউজ, রুপার গয়না আর ফ্ল্যাট স্যান্ডেল।",
    variants: [
      { sku: "SLK-BP-010-IND", colorNameEn: "Indigo", colorNameBn: "নীল", colorFamily: "blue", palette: ["#263B63", "#E9DFC9", "#E9DFC9"], priceTaka: 6900, compareAtTaka: 7900, stock: 7 },
    ],
    daysAgo: 4, salesCount: 30,
  },
  {
    slug: "kuasha-muslin-mist", sku: "MSL-011", nameEn: "Kuasha Muslin", nameBn: "কুয়াশা মসলিন",
    fabric: "muslin", weave: "handloom", occasions: ["formal", "wedding", "gift"], isHandloom: true,
    ...STD, blousePieceIncluded: false, weightGrams: 240, transparency: "sheer",
    shortEn: "Mist-grey muslin with a fine silver-thread edge.",
    shortBn: "মিহি রুপালি সুতোর কিনারায় কুয়াশা-ধূসর মসলিন।",
    descEn: "A soft, sheer muslin in a cool mist grey. Featherlight on the shoulder and lovely layered over a contrasting petticoat.",
    descBn: "শীতল কুয়াশা-ধূসর রঙের নরম, স্বচ্ছ মসলিন। কাঁধে পালকের মতো হালকা, বিপরীত রঙের পেটিকোটের ওপর চমৎকার।",
    stylingEn: "Silver or white-gold jewellery and a sleeveless blouse for evening.",
    stylingBn: "সন্ধ্যায় রুপা বা হোয়াইট-গোল্ড গয়না আর স্লিভলেস ব্লাউজ।",
    variants: [
      { sku: "MSL-011-MST", colorNameEn: "Mist grey", colorNameBn: "কুয়াশা ধূসর", colorFamily: "white", palette: ["#C9C6C0", "#ECEAE6", "#A9A9AE"], priceTaka: 16500, stock: 2 },
    ],
    daysAgo: 30, salesCount: 9,
  },
  {
    slug: "haater-kaaj-kantha-black", sku: "EMB-C-012", nameEn: "Haater Kaaj Kantha-stitch Saree", nameBn: "হাতের কাজ কাঁথা স্টিচ শাড়ি",
    fabric: "cotton", weave: "hand-embroidery", occasions: ["formal", "boishakh", "gift"], isHandloom: false,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 520, transparency: "opaque",
    shortEn: "Black cotton with multicolour running-stitch embroidery.",
    shortBn: "রঙিন রানিং-স্টিচ সূচিকর্মে কালো সুতি।",
    descEn: "Running-stitch embroidery in the kantha tradition traces leaves and lotus forms along the border and pallu, adding texture as well as colour.",
    descBn: "কাঁথার ঐতিহ্যে রানিং-স্টিচে পাড় ও আঁচলজুড়ে পাতা আর পদ্মের নকশা — রঙের সঙ্গে বুনটেরও ছোঁয়া।",
    stylingEn: "Keep the blouse plain black or mustard and let the stitching lead.",
    stylingBn: "ব্লাউজ সাদামাটা কালো বা সরিষা রঙের রাখুন, সূচিকর্মই হোক মূল।",
    variants: [
      { sku: "EMB-C-012-BLK", colorNameEn: "Black multicolour", colorNameBn: "কালো বহুরঙা", colorFamily: "black", palette: ["#201C1B", "#D9782D", "#4F6F3A"], priceTaka: 5800, stock: 4 },
    ],
    daysAgo: 6, salesCount: 22,
  },
  {
    slug: "everyday-cotton-check-blue", sku: "HDL-C-013", nameEn: "Everyday Cotton Check", nameBn: "প্রতিদিনের চেক সুতি",
    fabric: "cotton", weave: "handloom", occasions: ["everyday"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 450, transparency: "opaque",
    shortEn: "Breathable handloom cotton in a blue-and-white check.",
    shortBn: "নীল-সাদা চেকের আরামদায়ক তাঁতের সুতি।",
    descEn: "A hard-working everyday saree: breathable, easy to drape and quick to dry.",
    descBn: "প্রতিদিনের ভরসার শাড়ি: আরামদায়ক, সহজে পরা যায়, দ্রুত শুকায়।",
    stylingEn: "White blouse and a simple watch — office to evening.",
    stylingBn: "সাদা ব্লাউজ আর সাধারণ ঘড়ি — অফিস থেকে সন্ধ্যা।",
    variants: [
      { sku: "HDL-C-013-BLU", colorNameEn: "Blue check", colorNameBn: "নীল চেক", colorFamily: "blue", palette: ["#3C5F8C", "#F1ECE2", "#1F3552"], priceTaka: 1650, stock: 30 },
      { sku: "HDL-C-013-GRN", colorNameEn: "Green check", colorNameBn: "সবুজ চেক", colorFamily: "green", palette: ["#4F6F3A", "#F1ECE2", "#2E4424"], priceTaka: 1650, stock: 18 },
    ],
    daysAgo: 25, salesCount: 74,
  },
  {
    slug: "shapla-block-print-cotton-pink", sku: "BP-C-014", nameEn: "Shapla Block-print Cotton", nameBn: "শাপলা ব্লক প্রিন্ট সুতি",
    fabric: "cotton", weave: "block-print", occasions: ["everyday", "boishakh"], isHandloom: false,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 430, transparency: "opaque",
    shortEn: "Soft pink cotton block-printed with water-lily motifs.",
    shortBn: "শাপলা ফুলের ব্লক প্রিন্টে নরম গোলাপি সুতি।",
    descEn: "The shapla, Bangladesh's national flower, repeated in a gentle hand-printed grid.",
    descBn: "বাংলাদেশের জাতীয় ফুল শাপলা, হাতে ছাপা কোমল নকশায়।",
    stylingEn: "Green or white blouse; wooden or terracotta jewellery.",
    stylingBn: "সবুজ বা সাদা ব্লাউজ; কাঠ বা পোড়ামাটির গয়না।",
    variants: [
      { sku: "BP-C-014-PNK", colorNameEn: "Lotus pink", colorNameBn: "শাপলা গোলাপি", colorFamily: "pink", palette: ["#E2A3B1", "#7A2E45", "#4F6F3A"], priceTaka: 2100, stock: 12 },
    ],
    daysAgo: 18, salesCount: 39,
  },
  {
    slug: "durga-festive-half-silk", sku: "TNG-HS-015", nameEn: "Utshob Festive Half Silk", nameBn: "উৎসব হাফ সিল্ক",
    fabric: "half-silk", weave: "tangail", occasions: ["puja", "eid", "wedding"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 540, transparency: "opaque",
    shortEn: "Vermilion-orange half silk with a temple-style gold border.",
    shortBn: "মন্দির-ধাঁচের সোনালি পাড়ে সিঁদুর-কমলা হাফ সিল্ক।",
    descEn: "A bright festive half silk with a temple-motif border and a striped pallu.",
    descBn: "মন্দির-নকশার পাড় ও ডোরাকাটা আঁচলে উজ্জ্বল উৎসবের হাফ সিল্ক।",
    stylingEn: "A red or green blouse, gold bangles and alta.",
    stylingBn: "লাল বা সবুজ ব্লাউজ, সোনার চুড়ি আর আলতা।",
    variants: [
      { sku: "TNG-HS-015-ORG", colorNameEn: "Vermilion", colorNameBn: "সিঁদুর কমলা", colorFamily: "orange", palette: ["#D0562B", "#E8C06A", "#8E1B22"], priceTaka: 3950, stock: 9 },
    ],
    daysAgo: 10, salesCount: 44,
  },
  {
    slug: "shanti-linen-off-white", sku: "LIN-016", nameEn: "Shanti Linen", nameBn: "শান্তি লিনেন",
    fabric: "linen", weave: "handloom", occasions: ["formal", "everyday"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 500, transparency: "opaque",
    shortEn: "Textured off-white linen with a single gold line border.",
    shortBn: "একটি সোনালি রেখার পাড়ে বুনটযুক্ত অফ-হোয়াইট লিনেন।",
    descEn: "Crisp, breathable linen with a natural slub texture, edged with one quiet line of gold.",
    descBn: "প্রাকৃতিক বুনটের খসখসে, আরামদায়ক লিনেন — কিনারায় একটি নীরব সোনালি রেখা।",
    stylingEn: "Black or burgundy blouse for meetings; a chunky silver cuff on weekends.",
    stylingBn: "মিটিংয়ে কালো বা বারগান্ডি ব্লাউজ; ছুটির দিনে মোটা রুপার বালা।",
    variants: [
      { sku: "LIN-016-OWH", colorNameEn: "Off-white", colorNameBn: "অফ-হোয়াইট", colorFamily: "white", palette: ["#E9E2D3", "#D2C7B1", "#C49B65"], priceTaka: 3400, stock: 8 },
    ],
    daysAgo: 14, salesCount: 28,
  },
  {
    slug: "meghla-half-silk-jamdani", sku: "JMD-HS-017", nameEn: "Meghla Half-silk Jamdani", nameBn: "মেঘলা হাফ সিল্ক জামদানি",
    fabric: "half-silk", weave: "jamdani", occasions: ["eid", "formal", "gift"], isHandloom: true,
    ...STD, blousePieceIncluded: false, weightGrams: 430, transparency: "semi-sheer",
    shortEn: "Monsoon-grey half-silk Jamdani with silver and white motifs.",
    shortBn: "রুপালি ও সাদা নকশায় বর্ষার মেঘ-ধূসর হাফ সিল্ক জামদানি।",
    descEn: "Cloud-grey ground, silver and white motifs and a fine geometric border — understated and quietly luminous.",
    descBn: "মেঘ-ধূসর জমিন, রুপালি-সাদা নকশা আর মিহি জ্যামিতিক পাড় — সংযত, অথচ আলোকিত।",
    stylingEn: "A silver blouse or a deep navy one; pearl studs.",
    stylingBn: "রুপালি বা গাঢ় নেভি ব্লাউজ; মুক্তার দুল।",
    variants: [
      { sku: "JMD-HS-017-GRY", colorNameEn: "Cloud grey", colorNameBn: "মেঘ ধূসর", colorFamily: "white", palette: ["#7D8390", "#E6E6EA", "#C7C9CE"], priceTaka: 11200, stock: 3 },
    ],
    daysAgo: 8, salesCount: 15,
  },
  {
    slug: "tangail-mini-buti-plum", sku: "TNG-C-018", nameEn: "Tangail Mini Buti", nameBn: "টাঙ্গাইল মিনি বুটি",
    fabric: "cotton", weave: "tangail", occasions: ["everyday", "puja"], isHandloom: true,
    ...STD, blousePieceIncluded: true, blouseLengthCm: 80, weightGrams: 460, transparency: "opaque",
    shortEn: "Plum cotton with tiny woven buti and a mustard border.",
    shortBn: "ছোট বোনা বুটি ও সরিষা-হলুদ পাড়ে বেগুনি সুতি।",
    descEn: "Small, evenly spaced buti over a deep plum ground with a mustard border.",
    descBn: "গাঢ় বেগুনি জমিনে সমান দূরত্বে ছোট বুটি, সরিষা-হলুদ পাড়।",
    stylingEn: "Mustard blouse to echo the border.",
    stylingBn: "পাড়ের সঙ্গে মিলিয়ে সরিষা-হলুদ ব্লাউজ।",
    variants: [
      { sku: "TNG-C-018-PLM", colorNameEn: "Plum", colorNameBn: "বেগুনি", colorFamily: "purple", palette: ["#5E3A6E", "#E0B43A", "#E0B43A"], priceTaka: 2350, stock: 0 },
    ],
    daysAgo: 40, salesCount: 51,
  },
];

export const DEMO_CATEGORIES = [
  { slug: "jamdani", nameEn: "Jamdani", nameBn: "জামদানি", descEn: "Hand-inserted motifs, woven on the loom.", descBn: "তাঁতে হাতে বোনা নকশা।", rule: (p: DemoProduct) => p.weave === "jamdani" },
  { slug: "tangail", nameEn: "Tangail", nameBn: "টাঙ্গাইল", descEn: "Fine cotton and half silk with woven borders.", descBn: "বোনা পাড়ের মিহি সুতি ও হাফ সিল্ক।", rule: (p: DemoProduct) => p.weave === "tangail" },
  { slug: "silk", nameEn: "Silk", nameBn: "সিল্ক", descEn: "Pure and half silk for occasions.", descBn: "উপলক্ষের জন্য খাঁটি ও হাফ সিল্ক।", rule: (p: DemoProduct) => p.fabric === "silk" || p.fabric === "half-silk" },
  { slug: "muslin", nameEn: "Muslin", nameBn: "মসলিন", descEn: "Featherlight and sheer.", descBn: "পালকের মতো হালকা ও স্বচ্ছ।", rule: (p: DemoProduct) => p.fabric === "muslin" },
  { slug: "cotton", nameEn: "Cotton", nameBn: "সুতি", descEn: "Breathable, everyday elegance.", descBn: "আরামদায়ক, প্রতিদিনের সৌন্দর্য।", rule: (p: DemoProduct) => p.fabric === "cotton" },
  { slug: "katan", nameEn: "Katan", nameBn: "কাতান", descEn: "Dense silk brocade for celebrations.", descBn: "উৎসবের জন্য ঘন সিল্ক কারুকাজ।", rule: (p: DemoProduct) => p.weave === "katan" },
  { slug: "bridal", nameEn: "Bridal", nameBn: "ব্রাইডাল", descEn: "For the bride and her closest circle.", descBn: "কনে ও তাঁর আপনজনদের জন্য।", rule: (p: DemoProduct) => p.occasions.includes("wedding") && p.variants[0]!.priceTaka >= 14000 },
  { slug: "handloom", nameEn: "Handloom", nameBn: "তাঁত", descEn: "Woven by hand on traditional looms.", descBn: "ঐতিহ্যবাহী তাঁতে হাতে বোনা।", rule: (p: DemoProduct) => p.isHandloom },
  { slug: "festive", nameEn: "Festive", nameBn: "উৎসব", descEn: "Eid, Boishakh and Puja edits.", descBn: "ঈদ, বৈশাখ ও পূজার সংগ্রহ।", rule: (p: DemoProduct) => p.occasions.some((o) => ["eid", "boishakh", "puja"].includes(o)) },
  { slug: "everyday", nameEn: "Everyday elegance", nameBn: "প্রতিদিনের সৌন্দর্য", descEn: "Easy sarees for work and home.", descBn: "কাজ ও ঘরের জন্য সহজ শাড়ি।", rule: (p: DemoProduct) => p.occasions.includes("everyday") },
] satisfies Array<{ slug: string; nameEn: string; nameBn: string; descEn: string; descBn: string; rule: (p: DemoProduct) => boolean }>;
