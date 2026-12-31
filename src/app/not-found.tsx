import type { Metadata } from "next";
import { SiteFrame } from "@/components/site/Frame";
import { NotFoundText } from "@/components/site/NotFoundText";

export const metadata: Metadata = { title: { absolute: "Page not found | KEPLIX" }, robots: { index: false, follow: true } };

/** Any address that does not exist, on the website or in the app. */
export default function NotFound() {
  return (
    <SiteFrame>
      <NotFoundText />
    </SiteFrame>
  );
}
