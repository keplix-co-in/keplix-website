/**
 * Addresses of the old marketplace site on keplix.co.in that Google and old messages still know.
 * Used by next.config.ts (redirects) and robots.ts: Google must be allowed to open them, or it never sees where they moved.
 */
const HOST = (u?: string) => { try { return u ? new URL(u).origin : ""; } catch { return ""; } };

/** Car-owner articles and repair price guides, removed on 2026-12-31: the site is only for garages now. Their text is in git before that day. */
const REMOVED_ARTICLES = [
  "summer-car-care-check",
  "when-should-you-change-your-engine-oil",
  "how-to-choose-a-garage-you-can-actually-trust",
  "monsoon-car-care-what-actually-matters",
  "ev-maintenance-what-changes-and-what-doesn-t",
  "tyre-care-101-pressure-tread-and-rotation",
  "summer-car-care-checklist",
  "what-your-car-s-warning-lights-actually-mean",
  "how-to-read-a-car-service-bill",
  "car-insurance-claims-in-india-when-to-claim-and-when-to-pay",
  "buying-a-used-car-the-20-minute-inspection",
  "brake-warning-signs-you-should-not-ignore",
  "what-actually-affects-your-car-s-fuel-efficiency",
  "dealership-or-independent-garage-which-should-you-use",
];
const REMOVED_PRICE_GUIDES = [
  "car-service",
  "car-ac-repair",
  "car-battery-replacement",
  "tyre-replacement-wheel-alignment",
  "denting-painting",
  "car-wash-detailing",
  "breakdown-assistance",
  "car-accessories-fitting",
  "brake-repair",
];

/** Pages that moved for good. */
export const MOVED = [
  { source: "/faq", destination: "/help" },
  { source: "/contact", destination: "/help" },
  { source: "/about", destination: "/" },
  { source: "/business", destination: "/" },
  { source: "/beta", destination: "/" },
  ...REMOVED_ARTICLES.map((slug) => ({ source: `/blog/${slug}`, destination: "/blog" })),
  { source: "/services", destination: "/" },
  ...REMOVED_PRICE_GUIDES.map((slug) => ({ source: `/services/${slug}`, destination: "/" })),
];

/** Rules of the old marketplace, which customers of the old apps may still need. */
const OLD_RULES = [
  // The old phone apps may name this address as their policy page in the app stores.
  { source: "/privacy-policy", destination: "/privacy" },
  { source: "/refund-policy", destination: "/terms" },
  { source: "/partner-terms", destination: "/terms" },
  { source: "/cookie-policy", destination: "/privacy" },
];

/**
 * Not permanent. With OLD_SITE_URL set (the old site kept running at its own address), the old rules and the job links that were
 * sent to customers by message go there. Without it the rules go to ours, and an old job link shows "page not found".
 */
export function oldSiteRedirects(oldSite?: string) {
  const old = HOST(oldSite);
  if (!old) return OLD_RULES;
  return [...OLD_RULES.map((r) => ({ ...r, destination: old + r.source })), { source: "/job/:token", destination: `${old}/job/:token` }];
}

export const OLD_PAGES = [...MOVED, ...OLD_RULES].map((r) => r.source);
