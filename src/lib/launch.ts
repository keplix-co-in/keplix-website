/**
 * The opening of the new site: 1 January 2027, 12 noon in India. Until then only the home page is open, with the time left in place of
 * "Start free"; every other address shows the timer (src/proxy.ts). At noon the same server lets everyone in by itself: nothing has to
 * be published at that moment. All of this can be deleted after 2 January 2027 (list: docs/garage-os/TODO.md, section 2a).
 *
 * LAUNCH_GATE=off opens the site early (used for local builds). LAUNCH_PREVIEW_KEY lets the team in before noon: open
 * /?preview=KEY once and that browser is let in.
 */
export const OPENS_AT = Date.parse("2027-01-01T12:00:00+05:30");
export const PREVIEW_COOKIE = "kx_preview";

/** Files that must answer as usual before the opening: the old apps and Google read them. */
const ALWAYS = new Set(["/status.json", "/ads.txt", "/robots.txt", "/sitemap.xml", "/fdafde1ba405e7a9b54c03bd72ed932f.txt", "/app.webmanifest", "/sw.js", "/icon.svg", "/keplix-logo.png", "/keplix-logo-light.png", "/share.png"]);
export const alwaysOpen = (path: string) => ALWAYS.has(path) || path.startsWith("/_next/") || path.startsWith("/icons/") || path.startsWith("/screens/");

export const OPENS_TEXT = "1 January 2027 at 12 noon";
/** Is the site still closed? Never while developing. */
export const gateOn = (now: number) => process.env.NODE_ENV !== "development" && process.env.LAUNCH_GATE !== "off" && now < OPENS_AT;

export function timeParts(msLeft: number) {
  const s = Math.max(0, Math.ceil(msLeft / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60 };
}

/** The server's clock, for the pages that show the time left (made fresh for each visitor). */
export const serverNow = () => Date.now();
