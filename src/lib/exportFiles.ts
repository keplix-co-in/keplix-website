import type { CaPack } from "@/lib/caPack";
import { tk } from "@/lib/i18n";
/** Files for the CA (Finance board "Export for CA / Tally"). Pure functions: rows in, text out. */
export type Row = Record<string, string | number>;
export type Dataset = { name: string; rows: Row[] };

export const FORMATS = [
  { key: "PDF", ext: "pdf", note: tk("To read or print. Not for software.") },
  { key: "Excel", ext: "xls", note: tk("One sheet per item. Easy for your CA to filter.") },
  { key: "CSV", ext: "csv", note: tk("Plain rows. Opens in any tool.") },
  { key: "JSON", ext: "json", note: tk("For other software and apps.") },
  { key: "Tally XML", ext: "xml", note: tk("TallyPrime import. Sales, receipts, credit notes.") },
  { key: "GSTR-1 JSON", ext: "json", note: tk("For the GST portal offline tool.") },
] as const;
export type FormatKey = (typeof FORMATS)[number]["key"];

export const xmlEsc = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// CSV/formula injection: a customer-typed name like =HYPERLINK(...) would run when the CA opens the file in Excel/Sheets.
// Text starting with = + - @ (or tab/CR) gets a leading apostrophe so it is read as plain text. Real numbers are untouched.
/** A CSV file that Excel opens with Hindi and ₹ intact: Excel reads UTF-8 only when the file starts with this mark. */
export const csvBlob = (text: string) => new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" });
export const csvCell = (v: string | number | undefined) => { const t = typeof v === "string" && /^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? `'${v}` : String(v ?? ""); return `"${t.replace(/"/g, '""')}"`; };
const csvBlock = (rows: Row[]) => (rows.length === 0 ? "" : [Object.keys(rows[0]!).map(csvCell).join(","), ...rows.map((r) => Object.keys(rows[0]!).map((c) => csvCell(r[c])).join(","))].join("\n"));

/** One CSV: each item is a titled block, a blank line between them. */
export const toCsv = (sets: Dataset[]) => sets.map((d) => `${csvCell(d.name)}\n${csvBlock(d.rows)}`).join("\n\n");
export const toJson = (sets: Dataset[], meta: Record<string, unknown> = {}) => JSON.stringify({ ...meta, ...Object.fromEntries(sets.map((d) => [d.name, d.rows])) }, null, 2);

/** Excel 2003 XML workbook: one worksheet per item, opens in Excel and Google Sheets. */
export function toExcelXml(sets: Dataset[]) {
  const cell = (v: string | number | undefined) => (typeof v === "number" ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>` : `<Cell><Data ss:Type="String">${xmlEsc(v ?? "")}</Data></Cell>`);
  const sheet = (d: Dataset) => {
    const cols = d.rows[0] ? Object.keys(d.rows[0]) : [];
    return `<Worksheet ss:Name="${xmlEsc(d.name.slice(0, 31))}"><Table><Row>${cols.map((c) => cell(c)).join("")}</Row>${d.rows.map((r) => `<Row>${cols.map((c) => cell(r[c])).join("")}</Row>`).join("")}</Table></Worksheet>`;
  };
  return `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sets.map(sheet).join("")}</Workbook>`;
}

export const toPrintHtml = (title: string, sets: Dataset[]) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${xmlEsc(title)}</title><style>body{font:12px system-ui;margin:24px}h1{font-size:18px}h2{font-size:14px;margin:18px 0 6px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:3px 6px;text-align:left}</style></head><body><h1>${xmlEsc(title)}</h1>${sets.map((d) => `<h2>${xmlEsc(d.name)}</h2>${d.rows.length === 0 ? "<p>No records.</p>" : `<table><tr>${Object.keys(d.rows[0]!).map((c) => `<th>${xmlEsc(c)}</th>`).join("")}</tr>${d.rows.map((r) => `<tr>${Object.keys(d.rows[0]!).map((c) => `<td>${xmlEsc(r[c] ?? "")}</td>`).join("")}</tr>`).join("")}</table>`}`).join("")}</body></html>`;

export type TallyNames = { sales: string; cgst: string; sgst: string; igst: string; cash: string; bank: string; roundoff: string; debtors: string };
/** Ledger names of the buying side, set in the same place as the selling ones. */
export type BuyNames = { purchase: string; incgst: string; insgst: string; inigst: string; creditors: string; freight: string; tds: string; salary: string; salarydue: string; advances: string; owner: string };
export type RateRow = { rate: number; taxablePaise: number; cgstPaise: number; sgstPaise: number; igstPaise: number; taxPaise: number };
export type ExportBill = { number: number; invoiceNo: string; date: string; customer: string; gstin: string; supplyType: string; pos: string; status: string; totalPaise: number; paidPaise: number; balancePaise: number; paidBy: string; rates: RateRow[] };
export type ExportNote = { no: string; date: string; invoiceNo: string; customer: string; gstin: string; pos: string; totalPaise: number; rates: RateRow[] };

/** One row per invoice (or note) per GST rate. The invoice value is on the first row only, so a column total stays true. */
const rateRows = <T extends { rates: RateRow[]; totalPaise: number }>(list: T[], head: (x: T) => Row, tail: (x: T) => Row = () => ({})): Row[] =>
  list.flatMap((x) => x.rates.map((r, k) => ({ ...head(x), rate: r.rate, taxablePaise: r.taxablePaise, cgstPaise: r.cgstPaise, sgstPaise: r.sgstPaise, igstPaise: r.igstPaise, invoiceValuePaise: k === 0 ? x.totalPaise : "", ...tail(x) })));
export const salesRows = (bills: ExportBill[]) => rateRows(bills,
  (b) => ({ invoiceNo: b.invoiceNo, date: b.date, buyer: b.customer, buyerGstin: b.gstin, type: b.supplyType, placeOfSupply: b.pos, status: b.status }),
  (b) => ({ paidPaise: b.paidPaise, balancePaise: b.balancePaise, paidBy: b.paidBy }));
export const creditRows = (notes: ExportNote[]) => rateRows(notes,
  (n) => ({ noteNo: n.no, date: n.date, invoiceNo: n.invoiceNo, buyer: n.customer, buyerGstin: n.gstin, type: n.gstin ? "B2B" : "B2C", placeOfSupply: n.pos }));

/** For people and spreadsheets: every ...Paise column becomes rupees under the plain name. */
export const inRupees = (sets: Dataset[]): Dataset[] => sets.map((d) => ({
  name: d.name,
  rows: d.rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => (k.endsWith("Paise") ? [k.slice(0, -5), typeof v === "number" ? v / 100 : v] : [k, v])))),
}));

const tDate = (d: string) => d.slice(0, 10).replace(/-/g, "");
type Line = { ledger: string; parent: string; debit: boolean; paise: number };
/** A negative amount goes to the other side, so Tally never sees "--590.00". */
const flip = (l: Line): Line => (l.paise < 0 ? { ...l, debit: !l.debit, paise: -l.paise } : l);
const entry = (l: Line) => `<ALLLEDGERENTRIES.LIST><LEDGERNAME>${xmlEsc(l.ledger)}</LEDGERNAME><ISDEEMEDPOSITIVE>${l.debit ? "Yes" : "No"}</ISDEEMEDPOSITIVE><AMOUNT>${l.debit ? "-" : ""}${(l.paise / 100).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`;
/** The typed ledger name is the 18% one (9% + 9%); other rates get their own ledger, such as "Output CGST 2.5%". */
const taxLedger = (name: string, rate: number, share: number) => (rate === 18 ? name : `${name.replace(/\s*\d+(\.\d+)?\s*%?$/, "")} ${share}%`);

/**
 * TallyPrime import file: ledger masters first, then the vouchers. Sales: customer (debit) against sales and GST ledgers.
 * Receipts: cash or bank against the customer; a refund is a Payment voucher. Ledger names come from the owner's setup.
 */
/** Tally has no use for an entry of zero rupees, and refuses some of them. */
const inTally = {
  sale: (b: ExportBill) => b.status !== "cancelled" && b.totalPaise !== 0,
  receipt: (p: Row) => Number(p.amountPaise) !== 0,
  note: (c: ExportNote) => c.totalPaise !== 0,
};
export function toTallyXml(a: { sales: ExportBill[]; receipts: Row[]; credit: ExportNote[]; buying?: Buying }, n: TallyNames & Partial<BuyNames>) {
  const ledgers = new Map<string, string>(); const gstins = new Map<string, string>();
  const msgs: string[] = [];
  const voucher = (type: string, date: string, no: string | number, party: string, lines: Line[], ref = "") => {
    const done = lines.filter((l) => l.paise !== 0).map(flip);
    for (const l of done) ledgers.set(l.ledger, l.parent);
    msgs.push(`<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="${type}" ACTION="Create" OBJVIEW="Accounting Voucher View"><DATE>${tDate(date)}</DATE><VOUCHERTYPENAME>${type}</VOUCHERTYPENAME><VOUCHERNUMBER>${xmlEsc(no)}</VOUCHERNUMBER>${ref ? `<REFERENCE>${xmlEsc(ref)}</REFERENCE>` : ""}<PARTYLEDGERNAME>${xmlEsc(party)}</PARTYLEDGERNAME>${done.map(entry).join("")}</VOUCHER></TALLYMESSAGE>`);
  };
  const party = (name: string, debit: boolean, paise: number): Line => ({ ledger: name, parent: n.debtors, debit, paise });
  /** Sales and tax lines of an invoice or note, plus any paisa left over against its total. */
  const supply = (rates: RateRow[], totalPaise: number, debit: boolean): Line[] => {
    const tax = (ledger: string, paise: number): Line => ({ ledger, parent: "Duties & Taxes", debit, paise });
    const lines: Line[] = rates.flatMap((r) => [
      { ledger: n.sales, parent: "Sales Accounts", debit, paise: r.taxablePaise },
      tax(taxLedger(n.cgst, r.rate, r.rate / 2), r.cgstPaise), tax(taxLedger(n.sgst, r.rate, r.rate / 2), r.sgstPaise), tax(taxLedger(n.igst, r.rate, r.rate), r.igstPaise),
    ]);
    lines.push({ ledger: n.roundoff, parent: "Indirect Expenses", debit, paise: totalPaise - lines.reduce((s, l) => s + l.paise, 0) });
    return lines;
  };
  for (const b of a.sales.filter(inTally.sale)) {
    const who = b.customer || "Cash customer";
    voucher("Sales", b.date, b.invoiceNo, who, [party(who, true, b.totalPaise), ...supply(b.rates, b.totalPaise, false)]);
  }
  for (const p of a.receipts.filter(inTally.receipt)) {
    const who = String(p.customer || "Cash customer"); const paise = Number(p.amountPaise); const cash = p.method === "cash";
    voucher(paise < 0 ? "Payment" : "Receipt", String(p.date), p.billNumber ?? "", who, [{ ledger: cash ? n.cash : n.bank, parent: cash ? "Cash-in-Hand" : "Bank Accounts", debit: true, paise }, party(who, false, paise)]);
  }
  for (const c of a.credit.filter(inTally.note)) {
    const who = c.customer || "Cash customer";
    voucher("Credit Note", c.date, c.no, who, [...supply(c.rates, c.totalPaise, true), party(who, false, c.totalPaise)]);
  }
  if (a.buying) {
    const own = { ...BUY_DEFAULTS, ...n } as TallyNames & BuyNames;
    for (const v of buyVouchers(a.buying, own, ledgers)) { voucher(v.type, v.date, v.no, v.party, v.lines, v.ref); if (v.gstin) gstins.set(v.party, v.gstin); }
  }
  // "Sundry Debtors" and friends already exist as groups in every Tally company; only the ledgers are made
  const masters = [...ledgers].map(([name, parent]) => `<TALLYMESSAGE xmlns:UDF="TallyUDF"><LEDGER NAME="${xmlEsc(name)}" ACTION="Create"><NAME>${xmlEsc(name)}</NAME><PARENT>${xmlEsc(parent)}</PARENT>${gstins.has(name) ? `<GSTREGISTRATIONTYPE>Regular</GSTREGISTRATIONTYPE><PARTYGSTIN>${xmlEsc(gstins.get(name) ?? "")}</PARTYGSTIN>` : ""}</LEDGER></TALLYMESSAGE>`);
  return `<?xml version="1.0"?><ENVELOPE><HEADER><TALLYREQUEST>Import Data</TALLYREQUEST></HEADER><BODY><IMPORTDATA><REQUESTDESC><REPORTNAME>All Masters</REPORTNAME></REQUESTDESC><REQUESTDATA>${masters.join("")}${msgs.join("")}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`;
}

export type Buying = Pick<CaPack, "purchases" | "payments" | "returns" | "expenses" | "salaries" | "advances" | "cash">;
/** Same as the server's defaults, so a file made before the names arrive is still a valid one. */
export const BUY_DEFAULTS: BuyNames = { purchase: "Purchase - Spare Parts", incgst: "Input CGST 9%", insgst: "Input SGST 9%", inigst: "Input IGST 18%", creditors: "Sundry Creditors", freight: "Freight Inward", tds: "TDS Payable", salary: "Salary", salarydue: "Salary Payable", advances: "Staff Advances", owner: "Owner Capital" };
type BuyGroup = "purchases" | "payments" | "returns" | "expenses" | "salaries" | "advances" | "cash";
interface BuyVoucher { group: BuyGroup; type: string; date: string; no: string; ref: string; party: string; gstin?: string | null; lines: Line[] }
const GST_RATES = [5, 12, 18, 28, 40];
/** The GST rate a slip was charged at, or null when its tax fits none within a rupee (one slip with things at two rates). */
const slipRate = (net: number, tax: number) => { const off = (r: number) => Math.abs(tax - (net * r) / 100); const r = GST_RATES.reduce((a, b) => (off(b) < off(a) ? b : a)); return off(r) <= 100 ? r : null; };
const mixed = (name: string) => `${name.replace(/\s*\d+(\.\d+)?\s*%?$/, "")} mixed rate`;

/**
 * The buying side as Tally entries. GST goes to the input ledgers only when it may be claimed; otherwise it is part of the cost.
 * Tally keeps one ledger per name, so a supplier or expense that shares a name with a customer or a set ledger gets a word added.
 */
export function buyVouchers(b: Buying, n: TallyNames & BuyNames, taken: ReadonlyMap<string, string> = new Map()): BuyVoucher[] {
  const used = new Map([...taken].map(([k, v]) => [k.toLowerCase(), v]));
  const fixed: [string, string][] = [[n.sales, "Sales Accounts"], [n.cash, "Cash-in-Hand"], [n.bank, "Bank Accounts"], [n.roundoff, "Indirect Expenses"], [n.purchase, "Purchase Accounts"], [n.freight, "Direct Expenses"], [n.salary, "Indirect Expenses"], [n.salarydue, "Current Liabilities"], [n.advances, "Loans & Advances (Asset)"], [n.owner, "Capital Account"], ...[n.cgst, n.sgst, n.igst, n.incgst, n.insgst, n.inigst, n.tds].map((x): [string, string] => [x, "Duties & Taxes"])];
  for (const [name, parent] of fixed) used.set(name.toLowerCase(), parent);
  const named = (name: string, parent: string, word: string) => {
    const has = used.get(name.toLowerCase());
    const free = has === undefined || has === parent ? name : `${name} (${word})`;
    used.set(free.toLowerCase(), parent); return free;
  };
  const seller = (name: string) => named(name || "Supplier", n.creditors, "Supplier");
  const line = (ledger: string, parent: string, debit: boolean, paise: number): Line => ({ ledger, parent, debit, paise });
  const money = (mode: string, debit: boolean, paise: number) => mode === "cash" ? line(n.cash, "Cash-in-Hand", debit, paise) : mode === "owner" ? line(n.owner, "Capital Account", debit, paise) : line(n.bank, "Bank Accounts", debit, paise);
  const input = (rate: number | null, t: { cgstPaise: number; sgstPaise: number; igstPaise: number }, debit: boolean): Line[] => [
    line(rate === null ? mixed(n.incgst) : taxLedger(n.incgst, rate, rate / 2), "Duties & Taxes", debit, t.cgstPaise), line(rate === null ? mixed(n.insgst) : taxLedger(n.insgst, rate, rate / 2), "Duties & Taxes", debit, t.sgstPaise), line(rate === null ? mixed(n.inigst) : taxLedger(n.inigst, rate, rate), "Duties & Taxes", debit, t.igstPaise)];
  /** Parts at each rate, on the debit side when bought and the credit side when sent back. */
  const goods = (rates: RateRow[], claim: boolean, debit: boolean) => rates.flatMap((r) => [line(n.purchase, "Purchase Accounts", debit, r.taxablePaise + (claim ? 0 : r.taxPaise)), ...(claim ? input(r.rate, r, debit) : [])]);
  const out: BuyVoucher[] = [];
  const add = (v: Omit<BuyVoucher, "lines">, lines: Line[]) => { const real = lines.filter((l) => l.paise !== 0); if (real.length > 1) out.push({ ...v, lines: real }); };

  for (const p of b.purchases) {
    const who = seller(p.supplier); const lines = [...goods(p.rates, p.claim, true), line(n.freight, "Direct Expenses", true, p.freightPaise)];
    lines.push(line(n.roundoff, "Indirect Expenses", true, p.totalPaise - lines.reduce((s, l) => s + l.paise, 0)));
    add({ group: "purchases", type: "Purchase", date: p.date, no: p.no || p.billNo, ref: p.billNo, party: who, gstin: p.gstin }, [...lines, line(who, n.creditors, false, p.totalPaise)]);
  }
  for (const p of b.payments) {
    const who = seller(p.supplier);
    // A minus amount is money the supplier paid back: money comes in, so Tally needs a Receipt.
    if (p.amountPaise < 0) { add({ group: "payments", type: "Receipt", date: p.date, no: p.billNo, ref: p.ref, party: who, gstin: p.gstin }, [money(p.mode, true, -p.amountPaise), line(who, n.creditors, false, -p.amountPaise)]); continue; }
    add({ group: "payments", type: "Payment", date: p.date, no: p.billNo, ref: p.ref, party: who, gstin: p.gstin }, [line(who, n.creditors, true, p.amountPaise + p.tdsPaise), money(p.mode, false, p.amountPaise), line(n.tds, "Duties & Taxes", false, p.tdsPaise)]);
  }
  for (const r of b.returns) {
    const who = seller(r.supplier); const lines = goods(r.rates, r.claim, false);
    add({ group: "returns", type: "Debit Note", date: r.date, no: r.no, ref: "", party: who, gstin: r.gstin }, [line(who, n.creditors, true, lines.reduce((s, l) => s + l.paise, 0)), ...lines]);
  }
  for (const e of b.expenses) {
    const tax = e.cgstPaise + e.sgstPaise + e.igstPaise; const net = e.amountPaise - tax;
    const what = named(e.category, "Indirect Expenses", "Expense");
    add({ group: "expenses", type: "Payment", date: e.date, no: "", ref: "", party: what }, [line(what, "Indirect Expenses", true, net), ...input(slipRate(net, tax), e, true), money(e.mode, false, e.amountPaise)]);
  }
  for (const s of b.salaries) {
    const no = `${s.staff} ${s.month}`.trim();
    add({ group: "salaries", type: "Journal", date: s.date, no, ref: "", party: n.salarydue }, [line(n.salary, "Indirect Expenses", true, s.netPaise + s.advancePaise), line(n.salarydue, "Current Liabilities", false, s.netPaise), line(n.advances, "Loans & Advances (Asset)", false, s.advancePaise)]);
    add({ group: "salaries", type: "Payment", date: s.date, no, ref: "", party: n.salarydue }, [line(n.salarydue, "Current Liabilities", true, s.netPaise), money(s.mode, false, s.netPaise)]);
  }
  for (const v of b.advances) add({ group: "advances", type: "Payment", date: v.date, no: v.staff, ref: "", party: n.advances }, [line(n.advances, "Loans & Advances (Asset)", true, v.amountPaise), money(v.mode, false, v.amountPaise)]);
  for (const c of b.cash ?? []) {
    // Cash to the bank is a Contra in Tally. The owner's own money goes against the owner's ledger, never sales or costs.
    const into = c.kind === "owner_in"; const type = c.kind === "deposit" ? "Contra" : into ? "Receipt" : "Payment";
    const other = c.kind === "deposit" ? money("bank", true, c.amountPaise) : money("owner", !into, c.amountPaise);
    add({ group: "cash", type, date: c.date, no: "", ref: c.note, party: other.ledger }, [other, money("cash", into, c.amountPaise)]);
  }
  return out;
}
/** How many entries of each kind the Tally file will hold: counted from the file's own entries. */
export function tallyCounts(a: { sales: ExportBill[]; receipts: Row[]; credit: ExportNote[]; buying: Buying }, names: TallyNames & BuyNames) {
  const v = buyVouchers(a.buying, names); const of = (...g: BuyGroup[]) => v.filter((x) => g.includes(x.group)).length;
  const c = { sales: a.sales.filter(inTally.sale).length + a.receipts.filter(inTally.receipt).length, purchases: of("purchases", "payments"), expenses: of("expenses", "salaries"), notes: a.credit.filter(inTally.note).length + of("returns", "advances"), cash: of("cash") };
  return { ...c, total: c.sales + c.purchases + c.expenses + c.notes + c.cash };
}
