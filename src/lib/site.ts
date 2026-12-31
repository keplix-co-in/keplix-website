/** The public website: its address, the pages search engines may show, and the contact details printed on them. */
export const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://keplix.co.in").replace(/\/$/, "");
export const PUBLIC_PAGES = ["/", "/help", "/terms", "/privacy"] as const;

/** The picture WhatsApp, Facebook and LinkedIn show when a public page is shared. */
export const SHARE_IMAGE = [{ url: "/share.png", width: 1200, height: 630, alt: "KEPLIX, the operating system for your garage" }];

export const COMPANY = "Keplix Private Limited";
export const ADDRESS = "9/2659, Kailash Nagar, Gandhi Nagar, Delhi 110031";
/** Company registration number (CIN). Indian company law asks for it on the company website. */
export const CIN = "U74909DL2024PTC433827";
export const SUPPORT_EMAIL = "support@keplix.co.in";
/** The company's number, for WhatsApp and calls. */
export const COMPANY_PHONE = "+91 93540 80492";
/** Written for the visitor in the WhatsApp chat that the home page buttons open. They can change it before sending. */
export const WHATSAPP_HELLO = "Hi, I saw KEPLIX and want a quick demo for my garage.";
export const WHATSAPP_DEALERSHIP = "Hi, please tell me when the KEPLIX Dealership plan opens.";
export const PRIVACY_EMAIL = "privacy@keplix.co.in";

/** Prices and limits shown to the public. The server decides what is really charged and allowed (garage-os-backend settings PLANS). */
export const TRIAL_DAYS = 30;
export const SITE_PLANS = [
  { name: "Workshop Starter", rupees: 999, for: "Job cards, bills, dues and attendance" },
  { name: "Workshop Pro", rupees: 2499, for: "Everything, with stock, reminders, salary and reports" },
] as const;
/** [what you get, Workshop Starter, Workshop Pro] */

/** A monthly price with 18% GST, as people read it: 999 is "1,178.82". */
export const withGst = (rupees: number) => (Math.round(rupees * 118) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 });
