import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteFrame } from "@/components/site/Frame";
import { Home } from "@/components/site/Home";
import { gateOn, serverNow } from "@/lib/launch";
import { ADDRESS, COMPANY, SHARE_IMAGE, SITE, SITE_PLANS, SUPPORT_EMAIL } from "@/lib/site";

const title = "Garage management software for GST bills, job cards | KEPLIX";
const description = "Garage management software for car and bike workshops in India: job cards, WhatsApp estimates, GST bills, UPI and dues, on your phone. 30 days free.";
export const metadata: Metadata = {
  title: { absolute: title }, description, robots: { index: true, follow: true }, alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "KEPLIX", title, description, url: "/", images: SHARE_IMAGE },
};

const LD = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE}/#company`, name: "KEPLIX", legalName: COMPANY, url: SITE, logo: `${SITE}/keplix-logo.png`, email: SUPPORT_EMAIL, address: { "@type": "PostalAddress", streetAddress: ADDRESS.replace(/, Delhi 110031$/, ""), addressLocality: "Delhi", postalCode: "110031", addressCountry: "IN" } },
    { "@type": "WebSite", "@id": `${SITE}/#site`, name: "KEPLIX", url: SITE, publisher: { "@id": `${SITE}/#company` } },
    { "@type": "SoftwareApplication", name: "KEPLIX", applicationCategory: "BusinessApplication", operatingSystem: "Web", description, publisher: { "@id": `${SITE}/#company` }, offers: SITE_PLANS.map((p) => ({ "@type": "Offer", name: p.name, price: p.rupees, priceCurrency: "INR" })) },
  ],
};

export default async function HomePage() {
  await connection(); // made fresh for each visitor, so the time left is right and the page changes by itself at the opening
  const now = serverNow();
  const closedAt = gateOn(now) ? now : undefined;
  return <SiteFrame home closed={closedAt !== undefined}><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(LD).replace(/</g, "\\u003c") }} /><Home closedAt={closedAt} /></SiteFrame>;
}
