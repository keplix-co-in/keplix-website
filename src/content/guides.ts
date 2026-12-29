import postRows from "./posts.json";
import serviceRows from "./service-prices.json";

/**
 * Articles and price guides carried over from the old marketplace site, at the same
 * addresses, so their Google ranking is kept, plus the guides for garage owners. All of it is our own static text:
 * nothing here comes from a user or from the old server.
 */
export type Post = { slug: string; title: string; excerpt: string; category: string; readTime: number; publishedAt: string; updatedAt: string; content: string; /** language when it is not Indian English, e.g. Hindi in English letters */ lang?: string };
export type Service = {
  slug: string; name: string; heading: string; title: string; description: string; intro: string;
  included: string[]; signs: string[]; priceFrom: number; priceTo: number; duration: string;
  sections: { heading: string; body: string[] }[];
  priceTable: { item: string; range: string; note?: string }[];
  faqs: { question: string; answer: string }[];
};

export const POSTS: Post[] = [...(postRows as Post[])].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
/** Written for people who run a garage; everything else is for car owners. */
export const OWNER_CATEGORY = "For garages";
export const OWNER_POSTS = POSTS.filter((p) => p.category === OWNER_CATEGORY);
export const DRIVER_POSTS = POSTS.filter((p) => p.category !== OWNER_CATEGORY);
/** The free bill, estimate and job card maker. */
export const TOOL_PAGE = "/garage-bill-format";
export const SERVICES = serviceRows as Service[];

/** Which price guide goes with an article. An article with no close match has none. */
const PAIRS: Record<string, string> = {
  "when-should-you-change-your-engine-oil": "car-service",
  "how-to-read-a-car-service-bill": "car-service",
  "tyre-care-101-pressure-tread-and-rotation": "tyre-replacement-wheel-alignment",
  "summer-car-care-checklist": "car-ac-repair",
  "brake-warning-signs-you-should-not-ignore": "brake-repair",
  "car-insurance-claims-in-india-when-to-claim-and-when-to-pay": "denting-painting",
  "what-your-car-s-warning-lights-actually-mean": "breakdown-assistance",
};
export const serviceForPost = (slug: string) => SERVICES.find((s) => s.slug === PAIRS[slug]);
export const postsForService = (slug: string) => POSTS.filter((p) => PAIRS[p.slug] === slug);

export const GUIDE_PAGES = [TOOL_PAGE, "/blog", ...POSTS.map((p) => `/blog/${p.slug}`), "/services", ...SERVICES.map((s) => `/services/${s.slug}`)];

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const priceRange = (s: Service) => `${rupees(s.priceFrom)} to ${rupees(s.priceTo)}`;
export const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
