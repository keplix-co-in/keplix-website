import { formatPaise, rupeesToPaise } from "./money";
import type { Book } from "./reportBook";

/**
 * The free bill, estimate and job card maker on the public website (/garage-bill-format).
 * Everything is worked out on the visitor's own phone: nothing here is sent to our server.
 * Same-state work only (CGST + SGST). Which tax a repair for another state takes is an open question for the CA.
 */
export type DocKind = "bill" | "estimate" | "job";
export type GstKind = "none" | "regular" | "composition";
export interface Row { kind: "part" | "labour"; name: string; code: string; qty: string; rate: string; gst: string }
export interface Garage { name: string; address: string; phone: string; gstin: string; gst: GstKind }
export interface Draft {
  doc: DocKind; both: boolean; garage: Garage; no: string; date: string;
  customer: string; phone: string; address: string; customerGstin: string; vehicleNo: string; model: string; km: string;
  rows: Row[]; work: string; items: string; promised: string; note: string;
}

export const LABOUR_SAC = "998714";
export const GST_RATES = ["18", "5", "0"];
/** First four digits only; parts of the same car can fall under different codes. */
export const CODE_HINTS: [string, string][] = [["8708", "Car parts"], ["8714", "Bike parts"], ["2710", "Engine oil"], ["8421", "Oil, air and fuel filters"], ["4011", "Tyres"], ["8507", "Battery"], ["8511", "Spark plug"], [LABOUR_SAC, "Repair labour"]];
export const newRow = (kind: Row["kind"] = "part"): Row => ({ kind, name: "", code: kind === "labour" ? LABOUR_SAC : "", qty: "1", rate: "", gst: "18" });
export const GSTIN_SHAPE = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;

const used = (r: Row) => r.name.trim() !== "" || r.rate.trim() !== "";
/** Quantity in thousandths, so 3.5 litres never goes through float maths. Null when it is not a plain number above 0. */
export function qtyMilli(v: string): number | null {
  const t = v.trim();
  if (!/^\d{1,4}(\.\d{1,3})?$/.test(t)) return null;
  const [w, f = ""] = t.split(".");
  return Number(w) * 1000 + Number(f.padEnd(3, "0")) || null;
}
/** What is wrong with a line, or null. Empty lines are fine and are left out. */
export function rowProblem(r: Row): string | null {
  if (!used(r)) return null;
  if (!r.name.trim()) return "Write what this line is for.";
  if (qtyMilli(r.qty) === null) return "Quantity must be a number above 0.";
  return rupeesToPaise(r.rate) === null ? "Write the price in rupees, like 450." : null;
}

export interface Line { row: Row; amount: number }
export interface Sums { lines: Line[]; before: number; taxes: { rate: number; on: number; half: number }[]; total: number }
/** Tax is worked out once per rate on the total of that rate, half to CGST and half to SGST, so the two are always equal. */
export function sums(rows: Row[], gst: GstKind): Sums {
  const lines = rows.filter((r) => used(r) && !rowProblem(r)).map((row) => ({ row, amount: Math.round((qtyMilli(row.qty)! * rupeesToPaise(row.rate)!) / 1000) }));
  const before = lines.reduce((s, l) => s + l.amount, 0);
  const by = new Map<number, number>();
  if (gst === "regular") for (const l of lines) by.set(Number(l.row.gst), (by.get(Number(l.row.gst)) ?? 0) + l.amount);
  const taxes = [...by].filter(([rate]) => rate > 0).sort((a, b) => b[0] - a[0]).map(([rate, on]) => ({ rate, on, half: Math.round((on * rate) / 200) }));
  return { lines, before, taxes, total: before + taxes.reduce((s, t) => s + 2 * t.half, 0) };
}

export const docTitle = (doc: DocKind, gst: GstKind) => (doc === "job" ? "Job card" : doc === "estimate" ? "Estimate" : gst === "regular" ? "Tax invoice" : gst === "composition" ? "Bill of supply" : "Bill");
/** The law gives these exact words for a garage in the composition scheme. */
export const COMPOSITION_LINE = "Composition taxable person, not eligible to collect tax on supplies";

const HI: Record<string, string> = {
  "Job card": "जॉब कार्ड", Estimate: "अनुमानित ख़र्च", "Tax invoice": "टैक्स बिल", "Bill of supply": "सप्लाई का बिल", Bill: "बिल",
  "No.": "नंबर", Date: "तारीख़", Customer: "ग्राहक", Phone: "फ़ोन", Address: "पता", "Vehicle no.": "गाड़ी नंबर", Model: "मॉडल", "KM reading": "किलोमीटर",
  Item: "सामान या काम", "HSN/SAC": "HSN/SAC", Qty: "मात्रा", Rate: "रेट", Amount: "रकम", Parts: "पार्ट्स", Labour: "मज़दूरी",
  "Total before GST": "GST से पहले", Total: "कुल", "Work to do": "करने का काम", "Things left in the vehicle": "गाड़ी में रखा सामान",
  "Ready by": "कब तक तैयार", "Customer's signature": "ग्राहक के हस्ताक्षर", "For the garage": "गैराज की ओर से", Note: "नोट",
};
export const label = (en: string, both: boolean) => (both && HI[en] && HI[en] !== en ? `${en} / ${HI[en]}` : en);

export const showDate = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split("-").reverse().join("/") : "");
const taxRows = (s: Sums): [string, number][] => s.taxes.flatMap((t) => (["CGST", "SGST"] as const).map((n): [string, number] => [`${n} ${t.rate / 2}% on ${formatPaise(t.on)}`, t.half]));
/** The lines under the items: before tax, each tax, total. */
export const totalRows = (s: Sums): [string, number][] => [...(s.taxes.length ? [["Total before GST", s.before] as [string, number], ...taxRows(s)] : []), ["Total", s.total]];

/** Plain text for WhatsApp. */
export function shareText(d: Draft): string {
  const s = sums(d.rows, d.garage.gst);
  const head = [`*${d.garage.name.trim() || "Garage"}*`, [docTitle(d.doc, d.garage.gst), d.no.trim(), showDate(d.date)].filter(Boolean).join(" · "), [d.vehicleNo.trim(), d.model.trim()].filter(Boolean).join(" · ")];
  const body = d.doc === "job"
    ? [d.work.trim() && `Work to do:\n${d.work.trim()}`, d.promised.trim() && `Ready by: ${d.promised.trim()}`]
    : [s.lines.map((l) => `${l.row.name.trim()}${l.row.qty.trim() === "1" ? "" : ` x ${l.row.qty.trim()}`}: ${formatPaise(l.amount)}`).join("\n"), totalRows(s).map(([k, v]) => (k === "Total" ? `*Total: ${formatPaise(v)}*` : `${k}: ${formatPaise(v)}`)).join("\n")];
  return [head.filter(Boolean).join("\n"), ...body, d.note.trim(), d.garage.phone.trim() && `Call: ${d.garage.phone.trim()}`].filter(Boolean).join("\n\n");
}
/** Opens WhatsApp with the text ready; to the customer when a full Indian mobile number is typed. */
export function whatsappUrl(d: Draft): string {
  const n = d.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return `https://wa.me/${/^[6-9]\d{9}$/.test(n) ? `91${n}` : ""}?text=${encodeURIComponent(shareText(d))}`;
}

export const fileName = (d: Draft) => [docTitle(d.doc, d.garage.gst), d.no, d.vehicleNo].map((x) => x.trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "")).filter(Boolean).join("-");
/** The same bill as an Excel file. */
export function billBook(d: Draft): Book {
  const s = sums(d.rows, d.garage.gst); const reg = d.garage.gst === "regular"; const L = (t: string) => label(t, d.both);
  const facts: [string, string][] = [["Customer", d.customer], ["Phone", d.phone], ["Address", d.address], ["Customer GSTIN", reg ? d.customerGstin : ""], ["Vehicle no.", d.vehicleNo], ["Model", d.model], ["KM reading", d.km]];
  return {
    title: docTitle(d.doc, d.garage.gst), garage: [d.garage.name, d.garage.address, d.garage.phone, d.garage.gst !== "none" && d.garage.gstin && `GSTIN ${d.garage.gstin}`].filter(Boolean).join(", "),
    subtitle: [d.no && `No. ${d.no}`, showDate(d.date), d.doc === "bill" && d.garage.gst === "composition" && COMPOSITION_LINE].filter(Boolean).join(" · "), file: fileName(d),
    sheets: [{ name: docTitle(d.doc, d.garage.gst), tables: [
      { title: L("Customer"), cols: [{ label: "", kind: "text" }, { label: "", kind: "text" }], rows: facts.filter(([, v]) => v.trim()).map(([k, v]) => [L(k), v.trim()]) },
      { title: L("Item"), cols: [{ label: L("Item"), kind: "text" }, { label: "HSN/SAC", kind: "text" }, { label: L("Qty"), kind: "num" }, { label: L("Rate"), kind: "money" }, ...(reg ? [{ label: "GST", kind: "pct" as const }] : []), { label: L("Amount"), kind: "money" }],
        rows: s.lines.map((l) => [l.row.name.trim(), l.row.code.trim(), Number(l.row.qty), rupeesToPaise(l.row.rate), ...(reg ? [Number(l.row.gst)] : []), l.amount]) },
      { title: L("Total"), cols: [{ label: "", kind: "text" }, { label: L("Amount"), kind: "money" }], rows: totalRows(s).slice(0, -1), total: [L("Total"), s.total] },
    ] }],
  };
}
