import postRows from "./posts.json";

/** Guides for people who run a garage. All of it is our own static text: nothing here comes from a user or from a server. */
export type Post = { slug: string; title: string; excerpt: string; category: string; readTime: number; publishedAt: string; updatedAt: string; content: string; /** language when it is not Indian English, e.g. Hindi in English letters */ lang?: string };

export const POSTS: Post[] = [...(postRows as Post[])].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
/** The free bill, estimate and job card maker. */
export const TOOL_PAGE = "/garage-bill-format";
export const GUIDE_PAGES = [TOOL_PAGE, "/blog", ...POSTS.map((p) => `/blog/${p.slug}`)];

export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
