import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SiteFrame } from "@/components/site/Frame";
import { Home } from "@/components/site/Home";
import { OPENS_AT } from "@/lib/launch";

const page = (closedAt?: number) => renderToStaticMarkup(<SiteFrame home closed={closedAt !== undefined}><Home closedAt={closedAt} /></SiteFrame>);
const links = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("home page before and after the opening", () => {
  it("before: shows the time left and only links that work", () => {
    const html = page(OPENS_AT - ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000);
    expect([...html.matchAll(/<b>(\d+)<\/b>[dhms]/g)].map((m) => m[1])).toEqual(["2", "03", "04", "05"]);
    expect(html).not.toMatch(/Start free|Already use it|Open now/i);
    for (const l of links(html).filter((h) => !h.startsWith("#"))) expect(l).toMatch(/^(\/#(screens|roles|plans|questions)|mailto:.+|tel:\+919354080492|https:\/\/wa\.me\/919354080492\?text=.+)$/);
  });
  it("after: sign up, log in and the whole footer are back, and the timer is gone", () => {
    const html = page();
    expect(html).not.toContain('role="timer"');
    expect(html).toContain("Start Free");
    expect(links(html)).toEqual(expect.arrayContaining(["/signup", "/login", "/login/staff", "/help", "/blog", "/privacy", "/terms"]));
  });
});
