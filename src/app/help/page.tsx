import type { Metadata } from "next";
import { SiteFrame } from "@/components/site/Frame";
import { HelpCentre } from "./HelpCentre";

export const metadata: Metadata = { title: "Help and contact", description: "Talk to KEPLIX or find an answer: signing in, job cards, estimates, GST bills, UPI and dues, stock, your plan, refunds and your data.", robots: { index: true, follow: true }, alternates: { canonical: "/help" } };

export default function HelpPage() {
  return <SiteFrame><main><HelpCentre /></main></SiteFrame>;
}
