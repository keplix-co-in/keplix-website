import Link from "next/link";
import { BillMaker } from "@/components/site/BillMaker";
import { crumbs, ForGarages, guideMeta, GuidePage, reading } from "@/components/site/Guide";
import { OWNER_POSTS, TOOL_PAGE } from "@/content/guides";
import { SITE } from "@/lib/site";

const title = "Free garage bill format for car and bike repair";
const description = "Make a garage bill, estimate or job card in English or Hindi, with or without GST. Print it, save it as PDF or Excel, or send it on WhatsApp.";
export const metadata = guideMeta(TOOL_PAGE, title, description);

export default function BillFormatPage() {
  return (
    <GuidePage title={title} lead={description} ld={[
      { "@type": "WebApplication", name: title, description, url: `${SITE}${TOOL_PAGE}`, applicationCategory: "BusinessApplication", operatingSystem: "Any", browserRequirements: "Needs JavaScript", isAccessibleForFree: true, inLanguage: ["en-IN", "hi-IN"], publisher: { "@type": "Organization", "@id": `${SITE}/#company`, name: "KEPLIX", url: SITE } },
      crumbs([TOOL_PAGE, title]),
    ]}>
      <BillMaker />
      <div className={`mt-14 ${reading}`}>
        <h2>What a garage bill should show</h2>
        <p>Any garage, with or without GST:</p>
        <ul>
          <li>Your garage name, address and phone</li>
          <li>Bill number and date</li>
          <li>Customer name, vehicle number, model and KM reading</li>
          <li>Each part on its own line, with quantity and price</li>
          <li>Labour on its own line, not mixed into the parts</li>
          <li>The total, and a signature</li>
        </ul>
        <h2>If you are registered for GST</h2>
        <p>The paper is then called a tax invoice. It also needs your GSTIN, a running bill number of up to 16 characters that never repeats in a financial year, the HSN code for parts and SAC code for labour, and CGST and SGST shown separately. A business customer&apos;s name, address and GSTIN go on it too.</p>
        <p>In the composition scheme you cannot charge GST. You give a bill of supply with one fixed line on it, which this page adds for you. Without a GST number, never add GST to a bill.</p>
        <h2>Bill, estimate or job card?</h2>
        <ul>
          <li><strong>Job card:</strong> when the vehicle comes in. What the customer asked for, the KM reading and what was left inside.</li>
          <li><strong>Estimate:</strong> before the work. What it should cost, so the customer can say yes.</li>
          <li><strong>Bill:</strong> when the work is done.</li>
        </ul>
        <h2>Make your own garage bill book</h2>
        <p>Fill in your garage details and press &quot;Print it empty&quot;. You get the same paper with blank lines to fill by pen, which any print shop can turn into a pad.</p>
        <p>This page does the format for you. It is not tax advice, so show your first few bills to your CA.</p>
        <h2>More for garage owners</h2>
        <ul>{OWNER_POSTS.map((p) => <li key={p.slug}><Link href={`/blog/${p.slug}`} className="text-brand underline underline-offset-4">{p.title}</Link></li>)}</ul>
      </div>
      <ForGarages owner />
    </GuidePage>
  );
}
