"use client";
import { Analytics } from "@vercel/analytics/next";
import { usePathname } from "next/navigation";
import { PUBLIC_PAGES } from "@/lib/site";

/** Only these are counted. A list of what to count, not of what to skip, so a new private page is never counted by mistake. */
const COUNTED = new Set<string>([...PUBLIC_PAGES, "/garage-bill-format", "/blog"]);
export const isCounted = (path: string) => COUNTED.has(path) || /^\/blog\/[a-z0-9-]+$/.test(path);

/** Last check before anything is sent: public pages only, and never what follows ? or # (it can hold a sign-in or preview key). */
export function onlyPublic<T extends { url: string }>(event: T): T | null {
  const { origin, pathname } = new URL(event.url);
  return isCounted(pathname) ? { ...event, url: origin + pathname } : null;
}

/**
 * Counts visits to the public website with Vercel Web Analytics, without cookies. The garage app and the customer links
 * (/pay /e /s /r /u /join) are left out: their addresses hold secret codes. Off while developing: its test script is on another
 * site, which our security header blocks.
 */
export function VisitCount() {
  const path = usePathname();
  return process.env.NODE_ENV !== "development" && isCounted(path ?? "") ? <Analytics beforeSend={onlyPublic} /> : null;
}
