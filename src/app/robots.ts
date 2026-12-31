import type { MetadataRoute } from "next";
import { GUIDE_PAGES } from "@/content/guides";
import { OLD_PAGES } from "@/content/oldAddresses";
import { PUBLIC_PAGES, SITE } from "@/lib/site";

/** Only the public website may be crawled. The app and every customer link page stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", disallow: "/", allow: ["/$", ...[...PUBLIC_PAGES, ...GUIDE_PAGES, ...OLD_PAGES].filter((p) => p !== "/").map((p) => `${p}$`), "/_next/", "/screens/", "/icon.svg", "/keplix-logo.png", "/share.png", "/sitemap.xml", "/ads.txt", "/fdafde1ba405e7a9b54c03bd72ed932f.txt"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
