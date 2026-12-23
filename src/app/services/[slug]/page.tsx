import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { crumbs, ForGarages, guideMeta, GuidePage, reading } from "@/components/site/Guide";
import { postsForService, priceRange, SERVICES } from "@/content/guides";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => SERVICES.map(({ slug }) => ({ slug }));
const find = async (params: Props["params"]) => { const { slug } = await params; return SERVICES.find((s) => s.slug === slug); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = await find(params);
  return s ? guideMeta(`/services/${s.slug}`, s.title, s.description) : {};
}

export default async function ServicePage({ params }: Props) {
  const s = await find(params);
  if (!s) notFound();
  const posts = postsForService(s.slug);
  return (
    <GuidePage
      back={["/services", "All car repair prices"]} title={s.heading} lead={s.intro}
      meta={<>Usually {priceRange(s)}. Time: {s.duration}.</>}
      ld={[crumbs(["/services", "Car repair prices"], [`/services/${s.slug}`, s.name])]}
    >
      <div className={reading}>
        <h2>Price guide</h2>
        <p>Guide prices for hatchbacks and sedans in Delhi NCR. Larger and luxury cars cost more. Your garage gives the real price after seeing the car.</p>
        <table className="mt-4 w-full border-collapse text-left text-[17px] leading-normal">
          <thead><tr className="border-b border-line"><th scope="col" className="py-3 pr-4">Work</th><th scope="col" className="py-3 text-right">Usual price</th></tr></thead>
          <tbody>
            {s.priceTable.map((r) => (
              <tr key={r.item} className="border-b border-line align-top">
                <th scope="row" className="py-3 pr-4 font-normal"><span className="font-semibold">{r.item}</span>{r.note && <span className="block text-base text-ink-2">{r.note}</span>}</th>
                <td className="py-3 text-right whitespace-nowrap">{r.range}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <h2>What the work should include</h2>
        <ul>{s.included.map((x) => <li key={x}>{x}</li>)}</ul>
        <h2>Signs you need it</h2>
        <ul>{s.signs.map((x) => <li key={x}>{x}</li>)}</ul>
        {s.sections.map((x) => <section key={x.heading}><h2>{x.heading}</h2>{x.body.map((b) => <p key={b}>{b}</p>)}</section>)}
        <h2>Questions people ask</h2>
        {s.faqs.map((f) => <section key={f.question}><h3 className="mb-0 mt-6 text-lg font-bold">{f.question}</h3><p className="!mt-1">{f.answer}</p></section>)}
        {posts.length > 0 && <><h2>Read next</h2><ul className="!list-none !pl-0">{posts.map((p) => <li key={p.slug}><Link href={`/blog/${p.slug}`} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">{p.title}</Link></li>)}</ul></>}
      </div>
      <ForGarages />
    </GuidePage>
  );
}
