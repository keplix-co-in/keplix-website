import Link from "next/link";
import { crumbs, ForGarages, guideMeta, GuidePage } from "@/components/site/Guide";
import { longDate, POSTS } from "@/content/guides";

const title = "Car care guides for Indian drivers";
const description = "Plain advice on oil, tyres, brakes, warning lights, service bills and insurance claims, written for cars and roads in India.";
export const metadata = guideMeta("/blog", title, description);

export default function BlogPage() {
  return (
    <GuidePage title={title} lead={description} ld={[crumbs(["/blog", "Car care guides"])]}>
      <ul className="m-0 mt-8 list-none border-t border-line p-0">
        {POSTS.map((p) => (
          <li key={p.slug} className="grid gap-x-10 gap-y-1 border-b border-line py-6 md:grid-cols-[180px_1fr]">
            <p className="m-0 text-base text-ink-2">{longDate(p.publishedAt)}</p>
            <div>
              <h2 className="m-0 font-heading text-[23px] font-bold leading-tight tracking-[-0.015em]"><Link href={`/blog/${p.slug}`} className="inline-block py-1 text-ink underline-offset-4 hover:text-brand hover:underline">{p.title}</Link></h2>
              <p className="mb-0 mt-1 max-w-[62ch] text-[17px] leading-relaxed">{p.excerpt}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-8 text-[17px]"><Link href="/services" className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">What common car repairs cost</Link></p>
      <ForGarages />
    </GuidePage>
  );
}
