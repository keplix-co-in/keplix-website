import type { MetadataRoute } from "next";
import { GUIDE_PAGES, POSTS } from "@/content/guides";
import { PUBLIC_PAGES, SITE } from "@/lib/site";

const changed = new Map(POSTS.map((p) => [`/blog/${p.slug}`, p.updatedAt]));
export default function sitemap(): MetadataRoute.Sitemap {
  return [...PUBLIC_PAGES, ...GUIDE_PAGES].map((p) => ({ url: `${SITE}${p}`, ...(changed.has(p) && { lastModified: changed.get(p) }) }));
}
