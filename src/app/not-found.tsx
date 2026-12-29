import type { Metadata } from "next";
import Link from "next/link";
import { SiteFrame } from "@/components/site/Frame";

export const metadata: Metadata = { title: { absolute: "Page not found | KEPLIX" }, robots: { index: false, follow: true } };

/** Any address that does not exist, on the website or in the app. */
export default function NotFound() {
  return (
    <SiteFrame>
      <main className="kx-site nf">
        <h1>We could not find this page</h1>
        <p>The link may be old, or a letter in it may be wrong. If a garage sent you this link, ask them to send it again.</p>
        <div className="na">
          <Link className="b br" href="/">Go to home page</Link>
          <Link className="b bw" href="/app">Open my garage</Link>
          <Link className="b bw" href="/help">Get help</Link>
        </div>
      </main>
    </SiteFrame>
  );
}
