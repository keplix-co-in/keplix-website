import Link from "next/link";
import { crumbs, ForGarages, guideMeta, GuidePage } from "@/components/site/Guide";
import { priceRange, SERVICES } from "@/content/guides";

const title = "What car repairs and services cost";
const description = "Usual price ranges for servicing, AC, battery, tyres, brakes, denting and more, with what each job should include.";
export const metadata = guideMeta("/services", title, description);

export default function ServicesPage() {
  return (
    <GuidePage title={title} lead={description} meta="Guide prices for hatchbacks and sedans in Delhi NCR. Your garage gives the real one." ld={[crumbs(["/services", "Car repair prices"])]}>
      <ul className="m-0 mt-8 list-none border-t border-line p-0">
        {SERVICES.map((s) => (
          <li key={s.slug} className="grid gap-x-10 gap-y-1 border-b border-line py-6 md:grid-cols-[1fr_220px]">
            <div>
              <h2 className="m-0 font-heading text-[23px] font-bold leading-tight tracking-[-0.015em]"><Link href={`/services/${s.slug}`} className="inline-block py-1 text-ink underline-offset-4 hover:text-brand hover:underline">{s.name}</Link></h2>
              <p className="mb-0 mt-1 max-w-[62ch] text-[17px] leading-relaxed">{s.description}</p>
            </div>
            <p className="m-0 text-[17px] font-semibold md:pt-1.5 md:text-right">{priceRange(s)}</p>
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-8 text-[17px]"><Link href="/blog" className="inline-flex min-h-11 items-center text-brand underline underline-offset-4">Car care guides</Link></p>
      <ForGarages />
    </GuidePage>
  );
}
