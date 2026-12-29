import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import BlogPage from "@/app/blog/page";
import PostPage, * as post from "@/app/blog/[slug]/page";
import robots from "@/app/robots";
import ServicesPage from "@/app/services/page";
import ServicePage, * as service from "@/app/services/[slug]/page";
import { DRIVER_POSTS, OWNER_POSTS, POSTS, TOOL_PAGE, postsForService, SERVICES, serviceForPost } from "@/content/guides";
import nextConfig from "../../next.config";

afterEach(cleanup);
const at = (slug: string) => ({ params: Promise.resolve({ slug }) });
const ld = () => JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"];

it("keeps every address the old site had in Google", async () => {
  expect(DRIVER_POSTS).toHaveLength(13);
  expect(SERVICES).toHaveLength(9);
  expect(post.generateStaticParams()).toHaveLength(POSTS.length);
  expect(service.generateStaticParams()).toHaveLength(9);
  const to = new Map((await nextConfig.redirects!() as { source: string; destination: string }[]).map((r) => [r.source, r.destination]));
  for (const old of ["/faq", "/contact", "/about", "/business", "/beta", "/refund-policy", "/partner-terms", "/cookie-policy", "/privacy-policy", "/blog/summer-car-care-check"]) {
    expect(to.has(old), old).toBe(true);
    expect(to.has(to.get(old)!), `${old} is sent on twice`).toBe(false);
  }
  expect(POSTS.some((p) => `/blog/${p.slug}` === to.get("/blog/summer-car-care-check"))).toBe(true);
});

it("article text holds only plain tags, and links between articles and prices exist", () => {
  for (const p of POSTS) {
    expect((p.content.match(/<\/?[a-z0-9]+[^>]*>/gi) ?? []).filter((t) => !/^<\/?(p|h2|ul|li|strong|em|blockquote)>$/.test(t)), p.slug).toEqual([]);
    expect(p.updatedAt >= p.publishedAt).toBe(true);
  }
  expect(POSTS.filter((p) => serviceForPost(p.slug))).toHaveLength(7);
  expect(postsForService("car-service")).toHaveLength(2);
});

it("each article shows its title and text and is marked up for Google", async () => {
  for (const p of POSTS) {
    render(await PostPage(at(p.slug)));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(p.title);
    const [article, trail] = ld();
    expect(article).toMatchObject({ "@type": "BlogPosting", headline: p.title, datePublished: p.publishedAt });
    expect(trail.itemListElement).toHaveLength(3);
    const meta = await post.generateMetadata(at(p.slug));
    expect(meta).toMatchObject({ robots: { index: true }, alternates: { canonical: `/blog/${p.slug}` } });
    cleanup();
  }
});

it("guides for garage owners lead to the free bill maker, guides for car owners do not", async () => {
  expect(OWNER_POSTS.length).toBeGreaterThanOrEqual(4);
  for (const p of POSTS) {
    render(await PostPage(at(p.slug)));
    expect(!!document.querySelector(`main a[href="${TOOL_PAGE}"]`), p.slug).toBe(OWNER_POSTS.includes(p));
    if (OWNER_POSTS.includes(p)) {
      expect(`${p.title} | KEPLIX`.length, p.slug).toBeLessThanOrEqual(65);
      expect(p.excerpt.length, p.slug).toBeLessThanOrEqual(160);
      expect(ld()[0].inLanguage).toBe(p.lang ?? "en-IN");
    }
    cleanup();
  }
});

it("each price guide shows its prices and promises no booking", async () => {
  const seen = new Set<string>();
  for (const s of SERVICES) {
    render(await ServicePage(at(s.slug)));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(s.heading);
    expect(screen.getAllByRole("row")).toHaveLength(s.priceTable.length + 1);
    expect(`${s.title} ${s.description}`).not.toMatch(/\bbook|verified|compare/i);
    expect(s.title.length + " | KEPLIX".length).toBeLessThanOrEqual(65);
    expect(s.description.length).toBeLessThanOrEqual(160);
    seen.add(s.title); seen.add(s.description);
    cleanup();
  }
  expect(seen.size).toBe(18);
});

it("the two lists link to every page, and robots lets Google in", () => {
  const allow = [[robots().rules].flat()[0].allow!].flat();
  for (const [ui, base, rows] of [[<BlogPage key="b" />, "/blog", POSTS], [<ServicesPage key="s" />, "/services", SERVICES]] as const) {
    render(ui);
    expect(allow).toContain(`${base}$`);
    for (const r of rows) {
      expect(document.querySelector(`main a[href="${base}/${r.slug}"]`), r.slug).toBeTruthy();
      expect(allow).toContain(`${base}/${r.slug}$`);
    }
    cleanup();
  }
});
