"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";

/** English for a visitor; Hindi for someone who uses the app in Hindi. */
export function NotFoundText() {
  const tr = useT();
  return (
    <main className="kx-site nf">
      <h1>{tr("We could not find this page")}</h1>
      <p>{tr("The link may be old, or a letter in it may be wrong. If a garage sent you this link, ask them to send it again.")}</p>
      <div className="na">
        <Link className="b br" href="/">{tr("Go to home page")}</Link>
        <Link className="b bw" href="/app">{tr("Open my garage")}</Link>
        <Link className="b bw" href="/help">{tr("Get help")}</Link>
      </div>
    </main>
  );
}
