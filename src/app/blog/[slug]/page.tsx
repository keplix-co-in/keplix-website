import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { crumbs, ForGarages, guideMeta, GuidePage, reading } from "@/components/site/Guide";
import { longDate, OWNER_CATEGORY, POSTS, TOOL_PAGE, priceRange, serviceForPost } from "@/content/guides";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map(({ slug }) => ({ slug }));
const find = async (params: Props["params"]) => { const { slug } = await params; return POSTS.find((p) => p.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return p ? guideMeta(`/blog/${p.slug}`, p.title, p.excerpt, p) : {};
}

export default async function PostPage({ params }: Props) {
  const p = await find(params);
  if (!p) notFound();
  const url = `${SITE}/blog/${p.slug}`;
  const service = serviceForPost(p.slug);
  const owner = p.category === OWNER_CATEGORY;
  const more = POSTS.filter((x) => x.slug !== p.slug).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 3);
  const company = { "@type": "Organization", "@id": `${SITE}/#company`, name: "KEPLIX", url: SITE, logo: `${SITE}/keplix-logo.png` };
  return (
    <GuidePage
      back={["/blog", "All guides"]} title={p.title} lead={p.excerpt}
      meta={<><time dateTime={p.publishedAt}>{longDate(p.publishedAt)}</time>, {p.readTime} minute read</>}
      ld={[
        { "@type": "BlogPosting", headline: p.title, description: p.excerpt, datePublished: p.publishedAt, dateModified: p.updatedAt, mainEntityOfPage: url, url, inLanguage: p.lang ?? "en-IN", author: company, publisher: company },
        crumbs(["/blog", "Guides"], [`/blog/${p.slug}`, p.title]),
      ]}
    >
      {/* Our own text from src/content/posts.json. Never put anything a user typed through this. */}
      <article lang={p.lang} className={`mt-8 ${reading}`} dangerouslySetInnerHTML={{ __html: p.content }} />
      {owner && (
        <p className="mb-0 mt-10 max-w-[68ch] text-[17px] leading-relaxed">
          <Link href={TOOL_PAGE} className="text-brand underline underline-offset-4">Free garage bill and job card maker</Link>: fill it in on your phone, then print it or send it on WhatsApp.
        </p>
      )}
      {service && (
        <p className="mb-0 mt-10 max-w-[68ch] text-[17px] leading-relaxed">
          <Link href={`/services/${service.slug}`} className="text-brand underline underline-offset-4">{service.heading}</Link>: usually {priceRange(service)}.
        </p>
      )}
      <section className="mt-10 max-w-[68ch]">
        <h2 className="m-0 font-heading text-[23px] font-bold">Read next</h2>
        <ul className="m-0 mt-2 list-none p-0">
          {more.map((x) => <li key={x.slug}><Link href={`/blog/${x.slug}`} className="inline-flex min-h-11 items-center text-[17px] text-brand underline underline-offset-4">{x.title}</Link></li>)}
        </ul>
      </section>
      <ForGarages owner={owner} />
    </GuidePage>
  );
}
