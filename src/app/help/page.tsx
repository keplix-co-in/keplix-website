import { guideMeta } from "@/components/site/Guide";
import { SiteFrame } from "@/components/site/Frame";
import { HelpCentre } from "./HelpCentre";

export const metadata = guideMeta("/help", "Help and contact", "Talk to KEPLIX or find an answer: signing in, job cards, estimates, GST bills, UPI and dues, stock, your plan, refunds and your data.");

export default function HelpPage() {
  return <SiteFrame><main><HelpCentre /></main></SiteFrame>;
}
