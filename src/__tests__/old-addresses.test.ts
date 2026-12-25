import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import robots from "@/app/robots";
import { MOVED, OLD_PAGES, oldSiteRedirects } from "@/content/oldAddresses";
import nextConfig from "../../next.config";

const all = async () => await nextConfig.redirects!() as { source: string; destination: string; permanent: boolean; has?: unknown }[];

it("Google may open every old address, so it can see where the page moved", () => {
  const allow = [[robots().rules].flat()[0].allow].flat();
  for (const p of OLD_PAGES) expect(allow).toContain(`${p}$`);
  expect(allow.some((a) => a?.startsWith("/job"))).toBe(false);
});

it("old pages redirect, for good only when they really moved", async () => {
  const r = await all();
  for (const m of MOVED) expect(r.find((x) => x.source === m.source)).toMatchObject({ destination: m.destination, permanent: true });
  for (const p of ["/privacy-policy", "/refund-policy", "/partner-terms", "/cookie-policy"]) expect(r.find((x) => x.source === p)?.permanent).toBe(false);
  expect(r[r.findIndex((x) => x.has)]).toMatchObject({ destination: "https://keplix.co.in/:path*", permanent: true });
});

it("with the old site kept at its own address, old job links and rules go there", () => {
  const r = oldSiteRedirects("https://old.keplix.co.in/");
  expect(r).toContainEqual({ source: "/job/:token", destination: "https://old.keplix.co.in/job/:token" });
  expect(r).toContainEqual({ source: "/refund-policy", destination: "https://old.keplix.co.in/refund-policy" });
  for (const bad of [undefined, "", "not an address"]) expect(oldSiteRedirects(bad).map((x) => x.source)).not.toContain("/job/:token");
});

it("the files other sites and Google read are still here", () => {
  expect(JSON.parse(readFileSync("public/status.json", "utf8")).maintenance).toBe(false);
  expect(readFileSync("public/ads.txt", "utf8")).toContain("google.com");
  expect(existsSync("public/fdafde1ba405e7a9b54c03bd72ed932f.txt")).toBe(true);
});
