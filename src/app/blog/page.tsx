import Link from "next/link";
import { crumbs, ForGarages, guideMeta, GuidePage } from "@/components/site/Guide";
import { DRIVER_POSTS, longDate, OWNER_POSTS, TOOL_PAGE, type Post } from "@/content/guides";

const title = "Car care and garage guides for India";
const description = "Plain advice for car owners on oil, tyres, brakes and service bills, and for garage owners on GST, job cards and opening a workshop.";
export const metadata = guideMeta("/blog", title, description);

const List = ({ posts }: { posts: Post[] }) => (
  <ul className="m-0 mt-4 list-none border-t border-line p-0">
    {posts.map((p) => (
      <li key={p.slug} className="grid gap-x-10 gap-y-1 border-b border-line py-6 md:grid-cols-[180px_1fr]">
        <p className="m-0 text-base text-ink-2">{longDate(p.publishedAt)}</p>
        <div>
          <h3 className="m-0 font-heading text-[23px] font-bold leading-tight tracking-[-0.015em]"><Link href={`/blog/${p.slug}`} className="inline-block py-1 text-ink underline-offset-4 hover:text-brand hover:underline">{p.title}</Link></h3>
          <p className="mb-0 mt-1 max-w-[62ch] text-[17px] leading-relaxed">{p.excerpt}</p>
        </div>
      </li>
    ))}
  </ul>
);

export default function BlogPage() {
  return (
    <GuidePage title={title} lead={description} ld={[crumbs(["/blog", "Guides"])]}>
      <h2 className="mb-0 mt-10 font-heading text-[28px] font-bold tracking-[-0.015em]">For garage owners</h2>
      <p className="mb-0 mt-3 text-[17px]"><Link href={TOOL_PAGE} className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">Free garage bill and job card maker</Link></p>
      <List posts={OWNER_POSTS} />
      <h2 className="mb-0 mt-10 font-heading text-[28px] font-bold tracking-[-0.015em]">For car owners</h2>
      <List posts={DRIVER_POSTS} />
      <p className="mb-0 mt-8 text-[17px]"><Link href="/services" className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">What common car repairs cost</Link></p>
      <ForGarages />
    </GuidePage>
  );
}
