import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import BlogPage from "@/app/blog/page";
import PostPage, * as post from "@/app/blog/[slug]/page";
import { metadata as help } from "@/app/help/page";
import { metadata as privacy } from "@/app/privacy/page";
import robots from "@/app/robots";
import { metadata as terms } from "@/app/terms/page";
import { GUIDE_PAGES, POSTS, TOOL_PAGE } from "@/content/guides";
import { OLD_PAGES } from "@/content/oldAddresses";
import { PUBLIC_PAGES } from "@/lib/site";
import nextConfig from "../../next.config";

afterEach(cleanup);
const at = (slug: string) => ({ params: Promise.resolve({ slug }) });
const ld = () => JSON.parse(document.querySelector('script[type="application/ld+json"]')!.textContent!)["@graph"];

it("is only for garages: the old car-owner articles and price guides are gone, and their addresses lead to a page we have", async () => {
  expect(POSTS).toHaveLength(4);
  expect(POSTS.every((p) => p.category === "For garages")).toBe(true);
  expect(post.generateStaticParams()).toHaveLength(4);
  const pages = new Set<string>([...PUBLIC_PAGES, ...GUIDE_PAGES]);
  expect([...pages].some((p) => p.startsWith("/services"))).toBe(false);
  const moved = (await nextConfig.redirects!() as { source: string; destination: string }[]).filter((r) => OLD_PAGES.includes(r.source));
  expect(moved.filter((r) => r.source.startsWith("/blog/"))).toHaveLength(14);
  expect(moved.filter((r) => r.source.startsWith("/services"))).toHaveLength(10);
  expect(new Set(moved.map((r) => r.source)).size).toBe(OLD_PAGES.length);
  for (const r of moved) {
    expect(pages.has(r.destination), `${r.source} leads nowhere`).toBe(true);
    expect(pages.has(r.source), `${r.source} hides a page we still have`).toBe(false);
  }
});

it("guide text holds only plain tags", () => {
  for (const p of POSTS) {
    expect((p.content.match(/<\/?[a-z0-9]+[^>]*>/gi) ?? []).filter((t) => !/^<\/?(p|h2|ul|li|strong|em|blockquote)>$/.test(t)), p.slug).toEqual([]);
    expect(p.updatedAt >= p.publishedAt).toBe(true);
  }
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

it("every guide leads to the free bill maker and fits in a Google result", async () => {
  for (const p of POSTS) {
    render(await PostPage(at(p.slug)));
    expect(document.querySelector(`main a[href="${TOOL_PAGE}"]`), p.slug).toBeTruthy();
    expect(`${p.title} | KEPLIX`.length, p.slug).toBeLessThanOrEqual(65);
    expect(p.excerpt.length, p.slug).toBeLessThanOrEqual(160);
    expect(ld()[0].inLanguage).toBe(p.lang ?? "en-IN");
    cleanup();
  }
});

it("the list links to every guide, and robots lets Google in, with the pictures on the home page", () => {
  const allow = [[robots().rules].flat()[0].allow!].flat();
  render(<BlogPage />);
  for (const page of GUIDE_PAGES) {
    expect(allow).toContain(`${page}$`);
    if (page !== "/blog") expect(document.querySelector(`main a[href="${page}"]`), page).toBeTruthy();
  }
  expect(allow).toContain("/screens/");
});

it("help, terms and privacy show our picture when shared, and keep their own address", () => {
  for (const [path, m] of [["/help", help], ["/terms", terms], ["/privacy", privacy]] as const) {
    expect(m).toMatchObject({ robots: { index: true }, alternates: { canonical: path }, openGraph: { url: path, images: [{ url: "/share.png" }] } });
  }
});
