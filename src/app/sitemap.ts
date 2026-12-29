import type { MetadataRoute } from "next";
import { GUIDE_PAGES, POSTS } from "@/content/guides";
import { PUBLIC_PAGES, SITE } from "@/lib/site";

/** Only dates we really know. The guides list changes when its newest guide does. */
const newest = POSTS.map((p) => p.updatedAt).sort().at(-1)!;
const changed = new Map([["/blog", newest], ...POSTS.map((p): [string, string] => [`/blog/${p.slug}`, p.updatedAt])]);
export default function sitemap(): MetadataRoute.Sitemap {
  return [...PUBLIC_PAGES, ...GUIDE_PAGES].map((p) => ({ url: `${SITE}${p}`, ...(changed.has(p) && { lastModified: changed.get(p) }) }));
}
