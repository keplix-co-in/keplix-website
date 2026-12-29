import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { OPENS_TEXT, serverNow } from "@/lib/launch";
import { LaunchTimer } from "@/components/site/LaunchTimer";
import { Street } from "@/components/site/Street";
import { siteFonts } from "@/components/site/fonts";
import { SHARE_IMAGE, SUPPORT_EMAIL } from "@/lib/site";
import "@/components/site/site.css";

const title = `KEPLIX opens on ${OPENS_TEXT}`;
const description = "Garage management software for car and bike workshops in India: job cards, GST bills, UPI and dues, on your phone.";
export const metadata: Metadata = {
  title: { absolute: title }, description, robots: { index: true, follow: true }, alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "KEPLIX", title, description, url: "/", images: SHARE_IMAGE },
};

/** Shown at every address except the home page until the opening time (src/proxy.ts). */
export default async function OpeningPage() {
  await connection(); // made fresh for each visitor, so the time left is right
  return (
    <div className={`${siteFonts} kx-frame`}>
      <main className="kx-site op">
        <div className="oc">
          <p className="om">KEPLIX</p>
          <h1>This page opens on {OPENS_TEXT}</h1>
          <p className="os">Job cards, GST bills, UPI payments and dues for Indian garages, on your phone.</p>
          <LaunchTimer serverNow={serverNow()} />
          <p className="os"><Link href="/">See what KEPLIX does</Link></p>
          <p className="os"><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
        </div>
        <Street />
      </main>
    </div>
  );
}
