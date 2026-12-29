import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { OPENS_AT, timeParts } from "@/lib/launch";
import { proxy } from "@/proxy";

const KEY = "team-preview-key-1234";
const get = (path: string, cookie?: string) => proxy(new NextRequest(`https://keplix.co.in${path}`, cookie ? { headers: { cookie } } : undefined));
const shows = (r: Response) => r.headers.get("x-middleware-rewrite");
const through = (r: Response) => r.headers.get("x-middleware-next") === "1";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(OPENS_AT - 1000); vi.stubEnv("LAUNCH_PREVIEW_KEY", KEY); vi.stubEnv("LAUNCH_GATE", ""); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

describe("opening timer", () => {
  it("opens at 12 noon in India on 1 January 2027", () => {
    expect(new Date(OPENS_AT).toLocaleString("en-GB", { timeZone: "Asia/Kolkata" })).toBe("01/01/2027, 12:00:00");
  });
  it("the home page is open to everyone before the opening", () => { expect(through(get("/"))).toBe(true); expect(through(get("/?utm_source=x"))).toBe(true); });
  it.each(["/login", "/signup", "/app", "/app/bills", "/blog", "/help", "/pay/abc", "/no-such-page"])("one second before, %s shows only the timer", (p) => {
    const r = get(p);
    expect(shows(r)).toBe("https://keplix.co.in/opening");
    expect(r.status).toBe(503);
    expect(r.headers.get("retry-after")).toBe("1");
    expect(r.headers.get("cache-control")).toBe("no-store");
  });
  it.each(["/", "/login", "/app/bills", "/blog"])("at noon %s opens", (p) => { vi.setSystemTime(OPENS_AT); expect(through(get(p))).toBe(true); });
  it("after noon the timer page goes to the home page", () => { vi.setSystemTime(OPENS_AT); expect(get("/opening").headers.get("location")).toBe("https://keplix.co.in/"); });
  it("keeps the files the old apps and Google read", () => { for (const p of ["/status.json", "/robots.txt", "/sitemap.xml", "/ads.txt", "/share.png"]) expect(through(get(p))).toBe(true); });
  it("lets the team in with the key, and nobody with a wrong or missing key", () => {
    const r = get(`/app?preview=${KEY}`);
    expect(r.headers.get("location")).toBe("https://keplix.co.in/app");
    expect(r.headers.get("set-cookie")).toMatch(/HttpOnly/i);
    expect(through(get("/app", `kx_preview=${KEY}`))).toBe(true);
    expect(shows(get("/app?preview=wrong"))).toBeTruthy();
    expect(shows(get("/app", "kx_preview=wrong"))).toBeTruthy();
    vi.stubEnv("LAUNCH_PREVIEW_KEY", "");
    expect(shows(get("/app?preview="))).toBeTruthy();
    expect(shows(get("/app", "kx_preview="))).toBeTruthy();
  });
  it("splits the time left", () => {
    expect(timeParts(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 });
    expect(timeParts(-5000)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});
