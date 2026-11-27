import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: site.demoMode
      ? [{ userAgent: "*", disallow: "/" }] // demo deployments stay out of search engines
      : [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/*/checkout", "/*/account", "/*/order", "/*/cart"] }],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
