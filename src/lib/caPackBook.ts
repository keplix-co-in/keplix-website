import type { GstReport } from "@/lib/api";
import type { ExportBill, ExportNote, Row } from "@/lib/exportFiles";
import type { Book, BookSheet, BookTable, Col, Val } from "@/lib/reportBook";
import { taxOf, type CaPack } from "@/lib/caPack";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { tk } from "@/lib/i18n";

export type Tr = (en: string, vars?: Record<string, string | number | null | undefined>) => string;
/** Everything of one month. The page counts from this and every file is made from this, so they cannot disagree. */
export interface MonthData { pack: CaPack; gst: GstReport; bills: ExportBill[]; notes: ExportNote[]; receipts: Row[] }
export interface FixRow { key: string; title: string; note: string; action: string; href: string }

export const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", timeZone: "UTC" });
export const monthLong = (m: string) => `${monthName(m)} ${m.slice(0, 4)}`;
export const unpaidBills = (bills: ExportBill[]) => bills.filter((b) => b.status !== "cancelled" && b.balancePaise > 0);
export const isRegular = (p: CaPack) => p.garage.gstType === "regular";
export const MODES: Record<string, string> = { cash: tk("Cash"), upi: tk("UPI"), bank: tk("Bank"), card: tk("Card"), cheque: tk("Cheque"), owner: tk("Paid by the owner") };

/** What the CA would have to ask about. Kept short: many of the same kind become one row. */
export function fixRows(p: CaPack, tr: Tr): FixRow[] {
  const out: FixRow[] = []; const { noGstin, noHsn, noPhoto } = p.fixes;
  for (const s of noGstin.slice(0, noGstin.length > 5 ? 4 : 5)) out.push({ key: `g-${s.supplierId}`, title: tr("{a} has no GSTIN", { a: s.name }), note: tr(s.bills === 1 ? "1 bill of {b}. Your CA cannot claim its GST without the number." : "{a} bills of {b}. Your CA cannot claim their GST without the number.", { a: s.bills, b: formatPaise(s.totalPaise) }), action: tr("Add GSTIN"), href: "/app/suppliers" });
  if (noGstin.length > 5) { const rest = noGstin.slice(4); out.push({ key: "g-rest", title: tr("{a} more suppliers have no GSTIN", { a: rest.length }), note: tr("{a} bills of {b}. Your CA cannot claim their GST without the number.", { a: rest.reduce((n, s) => n + s.bills, 0), b: formatPaise(rest.reduce((n, s) => n + s.totalPaise, 0)) }), action: tr("Add GSTIN"), href: "/app/suppliers" }); }
  if (noHsn.length) out.push({ key: "hsn", title: tr(noHsn.length === 1 ? "1 part has no HSN code" : "{a} parts have no HSN code", { a: noHsn.length }), note: noHsn.length > 3 ? `${noHsn.slice(0, 3).map((x) => x.name).join(", ")} ${tr("and {a} more", { a: noHsn.length - 3 })}` : noHsn.length > 1 ? tr("{a} and {b}", { a: noHsn.slice(0, -1).map((x) => x.name).join(", "), b: noHsn.at(-1)!.name }) : noHsn[0]!.name, action: tr("Add codes"), href: "/app/catalogue" });
  if (noPhoto.length > 2) out.push({ key: "photos", title: tr("{a} purchase bills have no photo", { a: noPhoto.length }), note: noPhoto.slice(0, 3).map((x) => x.no || x.supplier).join(", ") + (noPhoto.length > 3 ? ` ${tr("and {a} more", { a: noPhoto.length - 3 })}` : ""), action: tr("Add photos"), href: "/app/purchases" });
  else for (const x of noPhoto) out.push({ key: `p-${x.id}`, title: tr("{a} has no bill photo", { a: x.no || x.supplier }), note: `${x.supplier}, ${formatPaise(x.totalPaise)}`, action: tr("Add photo"), href: "/app/purchases" });
  return out;
}

/** The Excel and PDF of the month pack: one sheet for each kind of record. */
export function caBook(d: MonthData, garage: string, tr: Tr): Book {
  const { pack: p, gst } = d; const month = monthLong(p.month);
  const text = (l: string): Col => ({ label: tr(l), kind: "text" }); const money = (l: string): Col => ({ label: tr(l), kind: "money" }); const num = (l: string): Col => ({ label: tr(l), kind: "num" });
  const sheets: BookSheet[] = [];
  /** `sum` false = a column of money that must not be added up. */
  const sheet = (name: string, cols: Col[], rows: Val[][], note?: string) => {
    const total: Val[] = cols.map((c, i) => (i === 0 ? tr("Total") : c.kind === "money" ? rows.reduce((s, r) => s + Number(r[i] ?? 0), 0) : null));
    sheets.push({ name: tr(name), tables: [{ title: `${tr(name)}, ${month}`, note: note ?? (rows.length ? undefined : tr("Nothing in this month.")), cols, rows, total: rows.length ? total : undefined }] });
  };
  const tax = [money("CGST"), money("SGST"), money("IGST")]; const mode = (m: string) => tr(MODES[m] ?? m);
  const fixes = fixRows(p, tr); const summary: BookTable[] = [];
  summary.push({ title: tr("Fix these first"), note: fixes.length ? undefined : tr("Nothing to fix."), cols: [text("What"), text("Details")], rows: fixes.map((f) => [f.title, f.note]) });
  summary.push({ title: tr("GST for {a}", { a: monthName(p.month) }), note: tr("From the books of the garage. Your CA decides the final amount."), cols: [text("GST"), ...tax, money("Total")], rows: [
    [tr("GST you collected"), gst.cgstPaise, gst.sgstPaise, gst.igstPaise ?? 0, gst.gstCollectedPaise],
    [tr("GST you paid to suppliers"), gst.inputCgstPaise, gst.inputSgstPaise, gst.inputIgstPaise ?? 0, gst.inputCreditPaise],
    ...(isRegular(p) ? [[tr("To pay, as per your books"), null, null, null, gst.toPayPaise], [tr("Credit left for next month"), null, null, null, gst.creditLeftPaise ?? 0]] : []),
  ] });
  sheets.push({ name: tr("Summary"), tables: summary });

  const supply = (x: { rates: ExportBill["rates"]; totalPaise: number }, head: Val[], tail: Val[] = []): Val[][] => x.rates.map((r, k) => [...head, r.rate, r.taxablePaise, r.cgstPaise, r.sgstPaise, r.igstPaise, k === 0 ? x.totalPaise : null, ...(k === 0 ? tail : tail.map(() => null))]);
  const rate: Col = { label: tr("GST rate"), kind: "pct" };
  const live = d.bills.filter((b) => b.status !== "cancelled"); const off = d.bills.length - live.length;
  sheet("Sales bills", [text("Bill"), text("Date"), text("Customer"), text("GSTIN"), rate, money("Before GST"), ...tax, money("Bill total"), money("Paid"), money("Unpaid")],
    live.flatMap((b) => supply(b, [b.invoiceNo || String(b.number), fmtDate(b.date), b.customer, b.gstin], [b.paidPaise, b.balancePaise])), off ? tr("{a} cancelled bills are left out.", { a: off }) : undefined);
  sheet("Payments received", [text("Date"), text("Bill"), text("Customer"), text("Paid by"), text("UTR"), money("Amount")], d.receipts.map((r) => [fmtDate(String(r.date)), String(r.billNumber), String(r.customer), mode(String(r.method)), String(r.utr), Number(r.amountPaise)]));
  sheet("Credit notes", [text("Note"), text("Date"), text("Against bill"), text("Customer"), text("GSTIN"), rate, money("Before GST"), ...tax, money("Total")], d.notes.flatMap((x) => supply(x, [x.no, fmtDate(x.date), x.invoiceNo, x.customer, x.gstin])));
  sheet("Unpaid bills", [text("Bill"), text("Date"), text("Customer"), money("Bill total"), money("Paid"), money("Unpaid")], unpaidBills(d.bills).map((b) => [b.invoiceNo || String(b.number), fmtDate(b.date), b.customer, b.totalPaise, b.paidPaise, b.balancePaise]));
  sheet("HSN summary", [text("HSN code"), text("What"), rate, money("Before GST"), ...tax, money("GST")], gst.hsn.map((h) => [h.code, h.what, h.rate, h.taxablePaise, h.cgstPaise, h.sgstPaise, h.igstPaise ?? 0, h.taxPaise]));
  if (isRegular(p)) sheet("GSTR-1", [text("Table"), num("Bills"), money("Before GST"), ...tax, money("GST")], gst.gstr1.map((g) => [g.type, g.invoices, g.taxablePaise, g.cgstPaise, g.sgstPaise, g.igstPaise ?? 0, g.taxPaise]));

  sheet("Purchase bills", [text("Our no."), text("Supplier bill"), text("Date"), text("Supplier"), text("GSTIN"), money("Before GST"), ...tax, money("Freight"), money("Round off"), money("Total"), text("GST can be claimed")],
    p.purchases.map((x) => [x.no, x.billNo, fmtDate(x.date), x.supplier, x.gstin ?? "", x.taxablePaise, x.cgstPaise, x.sgstPaise, x.igstPaise, x.freightPaise, x.roundOffPaise, x.totalPaise, tr(x.claim ? "Yes" : "No")]));
  sheet("Payments to suppliers", [text("Date"), text("Supplier"), text("GSTIN"), text("Bill"), text("Paid by"), text("UTR"), money("Paid"), money("TDS kept"), money("Total")], p.payments.map((x) => [fmtDate(x.date), x.supplier, x.gstin ?? "", x.billNo, mode(x.mode), x.ref, x.amountPaise, x.tdsPaise, x.amountPaise + x.tdsPaise]), p.payments.some((x) => x.amountPaise < 0) ? tr("A minus amount is money the supplier paid back.") : undefined);
  sheet("Goods sent back", [text("No."), text("Date"), text("Supplier"), text("GSTIN"), text("Reason"), money("Before GST"), ...tax, money("Total")], p.returns.map((x) => [x.no, fmtDate(x.date), x.supplier, x.gstin ?? "", x.reason, x.taxablePaise, x.cgstPaise, x.sgstPaise, x.igstPaise, x.totalPaise]));
  sheet("Expenses", [text("Date"), text("Type"), text("Paid to"), text("Note"), text("GSTIN"), text("Paid by"), money("Amount"), ...tax], p.expenses.map((x) => [fmtDate(x.date), tr(x.category), x.paidTo, x.note, x.gstin ?? "", mode(x.mode), x.amountPaise, x.cgstPaise, x.sgstPaise, x.igstPaise]), p.expenses.length ? tr("CGST, SGST and IGST are only what can be claimed. They are inside the amount.") : undefined);
  if (!p.payHidden) {
    sheet("Salaries", [text("Paid on"), text("Staff"), text("For month"), money("Pay"), money("Incentive"), money("Advance cut"), money("Paid"), text("Paid by")], p.salaries.map((x) => [fmtDate(x.date), x.staff, x.month, x.payPaise, x.incentivePaise, x.advancePaise, x.netPaise, mode(x.mode)]));
    sheet("Staff advances", [text("Date"), text("Staff"), text("Note"), text("Paid by"), money("Amount")], p.advances.map((x) => [fmtDate(x.date), x.staff, x.note, mode(x.mode), x.amountPaise]));
  }
  // One column each, so the totals never add money coming in to money going out.
  sheet("Cash and owner's money", [text("Date"), text("Note"), money("Cash put in the bank"), money("Owner put money in"), money("Owner took money out")], (p.cash ?? []).map((x) => [fmtDate(x.date), x.note, ...(["deposit", "owner_in", "owner_out"] as const).map((k) => (x.kind === k ? x.amountPaise : null))]));
  return { title: tr("Month pack for your CA"), subtitle: `${month}${p.garage.gstin ? ` · GSTIN ${p.garage.gstin}` : ""}`, garage, file: `keplix-${p.month}`, sheets };
}
