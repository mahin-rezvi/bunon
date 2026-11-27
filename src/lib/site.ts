/** Public, client-safe site configuration. */
export const site = {
  brand: process.env.NEXT_PUBLIC_BRAND_NAME || "Bunon",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/$/, ""),
  demoMode: process.env.NEXT_PUBLIC_DEMO_MODE !== "false",
  enable3d: process.env.NEXT_PUBLIC_ENABLE_3D !== "false",
  /** Demo contact details — replace with the real business details before launch. */
  contact: {
    phone: "+880 1XXX-XXXXXX",
    email: "care@example.com",
    hours: { en: "Saturday–Thursday, 10am–8pm", bn: "শনি–বৃহস্পতি, সকাল ১০টা–রাত ৮টা" },
    address: { en: "Demo address, Dhaka, Bangladesh", bn: "ডেমো ঠিকানা, ঢাকা, বাংলাদেশ" },
  },
  social: [
    { name: "Facebook", href: "https://facebook.com" },
    { name: "Instagram", href: "https://instagram.com" },
    { name: "YouTube", href: "https://youtube.com" },
  ],
} as const;
