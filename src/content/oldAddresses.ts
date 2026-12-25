/**
 * Addresses of the old marketplace site on keplix.co.in that Google and old messages still know.
 * Used by next.config.ts (redirects) and robots.ts: Google must be allowed to open them, or it never sees where they moved.
 */
const HOST = (u?: string) => { try { return u ? new URL(u).origin : ""; } catch { return ""; } };

/** Pages that moved for good. */
export const MOVED = [
  { source: "/faq", destination: "/help" },
  { source: "/contact", destination: "/help" },
  { source: "/about", destination: "/" },
  { source: "/business", destination: "/" },
  { source: "/beta", destination: "/" },
  { source: "/blog/summer-car-care-check", destination: "/blog/summer-car-care-checklist" },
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
