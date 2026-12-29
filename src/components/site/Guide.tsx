import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SHARE_IMAGE, SITE, TRIAL_DAYS } from "@/lib/site";
import { SiteFrame } from "./Frame";

/** Reading page for articles and price guides: way back, title, one line under it, then the text. */
export function GuidePage({ back, title, lead, meta, ld, children }: {
  back?: [string, string]; title: string; lead: string; meta?: ReactNode; ld?: object[]; children: ReactNode;
}) {
  return (
    <SiteFrame>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c") }} />}
      <main className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 md:py-10">
        {back && <Link href={back[0]} className="inline-flex min-h-11 items-center text-base text-brand underline underline-offset-4">{back[1]}</Link>}
        <h1 className="m-0 mt-2 max-w-[22ch] font-heading text-[34px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[52px]">{title}</h1>
        <p className="mb-0 mt-4 max-w-[62ch] text-lg leading-relaxed">{lead}</p>
        {meta && <p className="mb-0 mt-3 text-base text-ink-2">{meta}</p>}
        {children}
      </main>
    </SiteFrame>
  );
}

export const reading = "max-w-[68ch] text-[17px] leading-[1.7] [&_blockquote]:mx-0 [&_blockquote]:my-6 [&_blockquote]:border-0 [&_blockquote]:bg-[#fdecef] [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote_p]:m-0 [&_h2]:mb-0 [&_h2]:mt-10 [&_h2]:font-heading [&_h2]:text-[26px] [&_h2]:font-bold [&_h2]:leading-tight [&_h2]:tracking-[-0.015em] [&_li]:mt-2 [&_p]:mb-0 [&_p]:mt-4 [&_ul]:mb-0 [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6";

/** The one place these pages speak about the product. Most readers are car owners, so it says who it is for; `owner` is for pages written for garages. */
export const ForGarages = ({ owner = false }: { owner?: boolean }) => (
  <aside className="mt-12 max-w-[68ch] border-t border-line pt-6 text-[17px] leading-relaxed">
    {owner ? `KEPLIX keeps every job card, GST bill and customer due on your phone, so nothing is written twice. Free for ${TRIAL_DAYS} days.` : "Do you run a garage? KEPLIX keeps your job cards, GST bills and customer dues on your phone."}{" "}
    <Link href="/" className="text-brand underline underline-offset-4">See what it does</Link>
  </aside>
);

export const guideMeta = (path: string, title: string, description: string, article?: { publishedAt: string; updatedAt: string }): Metadata => ({
  title: { absolute: `${title} | KEPLIX` }, description, robots: { index: true, follow: true }, alternates: { canonical: path },
  openGraph: article
    ? { type: "article", siteName: "KEPLIX", title, description, url: path, images: SHARE_IMAGE, publishedTime: article.publishedAt, modifiedTime: article.updatedAt }
    : { type: "website", siteName: "KEPLIX", title, description, url: path, images: SHARE_IMAGE },
});

export const crumbs = (...rows: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["/", "KEPLIX"], ...rows].map(([p, name], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${SITE}${p === "/" ? "" : p}` })),
});
