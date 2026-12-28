import type { AgeingReport, JobsReport, SalesReport, StockReport } from "@/lib/api";
import type { ProfitReport, ProfitRow, CustRow } from "@/lib/team2";
import type { SalesExtra } from "@/lib/team";
import type { Book, BookSheet, BookTable, Col, Val } from "@/lib/reportBook";
import { tk } from "@/lib/i18n";
import { bucketLabel, buckets, byMonth, rangeLong, rangeShort, type Range } from "@/lib/reportPeriod";
import { fmtDate } from "@/lib/dates";

/** What the Reports page has loaded. A part is missing when this person's role may not see it, so the file can never hold more than the screen. */
export interface ReportData {
  kept?: ProfitReport; low?: ProfitRow[]; sales?: SalesReport & SalesExtra; ageing?: AgeingReport; jobs?: JobsReport; stock?: StockReport;
  customers?: { period?: { newCustomers: number; returning: number }; top: CustRow[] };
}
type Tr = (en: string, vars?: Record<string, string | number | null | undefined>) => string;

export const INK = { billed: "#c2410c", received: "#1d4ed8", full: "#3b362f", quick: "#b3ab9e", soft: "#d4cec2", plain: "#8a8072" } as const;
const PAY: Record<string, { label: string; color: string }> = { upi: { label: tk("UPI"), color: "#1d4ed8" }, cash: { label: tk("Cash"), color: "#93b4f5" }, card: { label: tk("Card"), color: "#0f766e" }, bank: { label: tk("Bank"), color: "#7a4b05" } };
export const AGE: Record<string, { label: string; color: string }> = { "0-15": { label: tk("0 to 15 days"), color: "#d4cec2" }, "16-30": { label: tk("16 to 30 days"), color: "#e8b04a" }, "31-60": { label: tk("31 to 60 days"), color: "#d9503f" }, "60+": { label: tk("Over 60 days"), color: "#9b1c1c" } };

export const share = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

/** Billed and received in each bar of the period. The server sends only days that had a bill or a payment. */
export function salesBars(s: SalesReport, whole: Range) {
  return buckets(whole).map((b) => {
    const days = s.perDay.filter((d) => d.date >= b.from && d.date <= b.to);
    return { ...b, label: bucketLabel(b, whole), billed: days.reduce((n, d) => n + d.billedPaise, 0), received: days.reduce((n, d) => n + d.collectedPaise, 0) };
  });
}
export function jobBars(j: JobsReport, whole: Range) {
  const from = byMonth(whole) && j.months?.length ? j.months : j.weeks;
  return from.map((w) => {
    const b = w.from && w.to ? { from: w.from, to: w.to } : null;
    return { from: b?.from ?? "", to: b?.to ?? "", label: b ? bucketLabel(b, whole) : ("label" in w ? String(w.label) : ""), full: w.full ?? w.jobs, quick: w.quick ?? 0, jobs: w.jobs };
  });
}
/** How the bills of this period were paid. These rows add up to what was billed. */
export function payRows(s: SalesReport & SalesExtra) {
  const rows = s.paidByMode.map((m) => ({ key: m.method, label: PAY[m.method]?.label ?? m.method, color: PAY[m.method]?.color ?? INK.plain, paise: m.amountPaise }));
  if (s.paidUnrecordedPaise > 0) rows.push({ key: "other", label: tk("Paid, way not noted"), color: INK.plain, paise: s.paidUnrecordedPaise });
  if (s.unpaidPaise > 0) rows.push({ key: "udhaar", label: tk("On udhaar"), color: INK.soft, paise: s.unpaidPaise });
  return rows;
}
/** Labour against mechanics' salaries, parts against what they cost. */
export const earnRows = (p: ProfitReport) => [
  { key: "labour", label: tk("Labour"), costLabel: tk("mechanics' salaries"), sold: p.labourPaise, cost: p.mechanicSalariesPaise, left: p.labourPaise - p.mechanicSalariesPaise },
  { key: "parts", label: tk("Parts"), costLabel: tk("parts cost"), sold: p.partsPaise, cost: p.partsCostPaise, left: p.partsPaise - p.partsCostPaise },
];
export const costRows = (p: ProfitReport) => [
  { key: "parts", label: tk("Parts you used"), color: "#8a8072", paise: p.partsCostPaise }, { key: "salaries", label: tk("Salaries"), color: "#b3ab9e", paise: p.salariesPaise },
  { key: "other", label: tk("Other expenses"), color: "#e0dacd", paise: p.otherExpensesPaise },
];
export const lastsText = (d: number | null | undefined, tr: Tr) => (d === undefined ? "" : d === null ? tr("Not used lately") : d <= 0 ? tr("Finished") : tr(d === 1 ? "1 day" : "{a} days", { a: d }));
export const monthLabel = (m: string) => `${new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" })} ${m.slice(0, 4)}`;

const sum = (rows: Val[][], i: number) => rows.reduce((s, r) => s + Number(r[i] ?? 0), 0);

export function reportBook(d: ReportData, whole: Range, garage: string, tr: Tr): Book {
  const text = (l: string): Col => ({ label: l, kind: "text" }); const money = (l: string): Col => ({ label: l, kind: "money" }); const num = (l: string): Col => ({ label: l, kind: "num" });
  const sheets: BookSheet[] = []; const add = (name: string, tables: BookTable[]) => { if (tables.length) sheets.push({ name, tables }); };

  // two tables, because a column holds either money or a count, never both
  const moneyLines: Val[][] = []; const countLines: Val[][] = [];
  if (d.kept) moneyLines.push([tr("What you kept"), d.kept.keptPaise, d.kept.prev.keptPaise]);
  if (d.sales) moneyLines.push([tr("Billed, with GST"), d.sales.billedPaise, d.sales.prev.billedPaise], [tr("Money received"), d.sales.collectedPaise, d.sales.prev.collectedPaise], [tr("Average bill"), d.sales.avgBillPaise, d.sales.prev.avgBillPaise]);
  if (d.jobs) countLines.push([tr("Jobs done"), d.jobs.done, d.jobs.prevDone]);
  const prev = d.kept?.prev ?? d.sales?.prev; const before = prev ? rangeShort(prev, tr) : tr("Period before");
  const top: BookTable[] = [];
  if (moneyLines.length) top.push({ title: tr("Money at a glance"), cols: [text(tr("What")), money(tr("This period")), money(before)], rows: moneyLines });
  if (countLines.length) top.push({ title: tr("Jobs at a glance"), cols: [text(tr("What")), num(tr("This period")), num(before)], rows: countLines });
  const now: Val[][] = [];
  if (d.jobs) now.push([tr("Jobs open right now"), d.jobs.open]);
  if (d.stock) now.push([tr("Parts running low"), d.stock.lowCount]);
  if (now.length) top.push({ title: tr("As it is today"), cols: [text(tr("What")), num(tr("Count"))], rows: now });
  add(tr("Summary"), top);

  if (d.kept) {
    const p = d.kept; const costs = costRows(p);
    const t: BookTable[] = [
      { title: tr("From sales to what you kept"), note: tr("Sales are before GST. Salaries count in the month they are paid."), cols: [text(tr("What")), money(tr("Amount"))],
        rows: [[tr("Sales before GST"), p.salesPaise], ...costs.map((c): Val[] => [tr(c.label), -c.paise])], total: [tr("What you kept"), p.keptPaise] },
      { title: tr("Profit each month"), cols: [text(tr("Month")), money(tr("You kept")), money(tr("Sales before GST"))], rows: p.months.map((m) => [monthLabel(m.month), m.keptPaise, m.salesPaise]), graph: { kind: "col", series: [{ col: 1, color: INK.billed }] } },
      { title: tr("What earns for you"), cols: [text(tr("What")), money(tr("Sold")), money(tr("Cost")), money(tr("Left with you"))], rows: earnRows(p).map((e) => [tr(e.label), e.sold, e.cost, e.left]), graph: { kind: "col", series: [{ col: 3, color: INK.billed }, { col: 2, color: INK.soft }] } },
    ];
    if (d.low?.length) t.push({ title: tr("Jobs that earned the least"), cols: [text(tr("Job")), text(tr("Car")), text(tr("Work")), money(tr("Billed")), money(tr("Left with you")), { label: tr("Margin"), kind: "pct" }], rows: d.low.map((r) => [`#${r.number}`, `${r.plate} ${r.car}`.trim(), r.type, r.billedPaise, r.profitPaise, r.marginPct]) });
    add(tr("Profit"), t);
  }
  if (d.sales) for (const x of salesSheets(d.sales, whole, tr)) add(x.name, x.tables);
  if (d.ageing) add(tr("Udhaar"), ageingTables(d.ageing, tr));
  if (d.jobs) add(tr("Jobs and mechanics"), jobTables(d.jobs, whole, tr));
  if (d.stock) add(tr("Stock"), stockTables(d.stock, tr));
  if (d.customers) {
    const c = d.customers; const t: BookTable[] = [];
    if (c.period) t.push({ title: tr("New and returning"), cols: [text(tr("Who")), num(tr("People"))], rows: [[tr("Came back again"), c.period.returning], [tr("New customers"), c.period.newCustomers]], total: [tr("Total"), c.period.returning + c.period.newCustomers], graph: { kind: "bar", series: [{ col: 1, color: INK.full }], colors: [INK.full, INK.quick] } });
    if (c.top.length) t.push({ title: tr("Who spends the most"), note: tr("Last 12 months, with GST"), cols: [text(tr("Customer")), money(tr("Amount"))], rows: c.top.map((r) => [r.customer.name, r.spentPaise]), graph: { kind: "bar", series: [{ col: 1, color: INK.plain }] } });
    add(tr("Customers"), t);
  }
  return oneBook(tr("Reports"), rangeLong(whole, tr), garage, `reports-${whole.from}-${whole.to}`, sheets);
}

/** `daily` adds a row for each day: only the sales page's own file has it, the one-page report stays short. */
export function salesSheets(s: NonNullable<ReportData["sales"]>, whole: Range, tr: Tr, daily = false): BookSheet[] {
  const text = (l: string): Col => ({ label: l, kind: "text" }); const money = (l: string): Col => ({ label: l, kind: "money" }); const num = (l: string): Col => ({ label: l, kind: "num" });
  const period = byMonth(whole) ? tr("Month") : tr("Dates"); const span = (b: { from: string; to: string; label: string }) => (b.from ? rangeShort(b, tr) : b.label);
  const bars = salesBars(s, whole).map((b): Val[] => [span(b), b.billed, b.received]); const pay = payRows(s);
  return [{ name: tr("Sales"), tables: [
      { title: byMonth(whole) ? tr("Billed and received each month") : tr("Billed and received each week"), cols: [text(period), money(tr("Billed")), money(tr("Received"))], rows: bars, total: [tr("Total"), sum(bars, 1), sum(bars, 2)], graph: { kind: "col", series: [{ col: 1, color: INK.billed }, { col: 2, color: INK.received }] } },
      { title: tr("How the money came"), cols: [text(tr("How they paid")), money(tr("Amount"))], rows: pay.map((r) => [tr(r.label), r.paise]), total: [tr("Billed"), s.billedPaise], graph: { kind: "bar", series: [{ col: 1, color: INK.received }], colors: pay.map((r) => r.color) } },
      { title: tr("What was sold"), cols: [text(tr("What")), money(tr("Amount"))], rows: [[tr("Labour"), s.labourPaise], [tr("Parts"), s.partsPaise], ...(s.otherPaise ? [[tr("Other sales"), s.otherPaise] as Val[]] : []), [tr("GST you collected"), s.taxPaise]] },
      ...(s.topServices.length ? [{ title: tr("Work that sold the most"), cols: [text(tr("Work")), num(tr("Jobs")), money(tr("Amount"))], rows: s.topServices.map((x): Val[] => [x.name, x.jobs, x.amountPaise]) }] : []),
      ...(daily && s.perDay.length ? [{ title: tr("Day by day"), cols: [text(tr("Date")), num(tr("Bills")), money(tr("Billed")), money(tr("Received"))], rows: s.perDay.map((x): Val[] => [fmtDate(x.date), x.bills, x.billedPaise, x.collectedPaise]), total: [tr("Total"), s.perDay.reduce((n, x) => n + x.bills, 0), s.perDay.reduce((n, x) => n + x.billedPaise, 0), s.perDay.reduce((n, x) => n + x.collectedPaise, 0)] }] : []),
  ] }];
}
export function ageingTables(a: AgeingReport, tr: Tr): BookTable[] {
  const rows = [...a.customers].sort((x, y) => y.ageDays - x.ageDays);
  return [
    { title: tr("How old is the money"), note: tr("As it is today"), cols: [{ label: tr("Age"), kind: "text" }, { label: tr("People"), kind: "num" }, { label: tr("Amount"), kind: "money" }], rows: a.buckets.map((b) => [tr(AGE[b.key]?.label ?? b.label), b.customers, b.totalPaise]), total: [tr("Total"), a.customers.length, a.totalPaise], graph: { kind: "bar", series: [{ col: 2, color: "#d9503f" }], colors: a.buckets.map((b) => AGE[b.key]?.color ?? INK.soft) } },
    { title: tr("Who owes you"), cols: [{ label: tr("Customer"), kind: "text" }, { label: tr("Vehicle"), kind: "text" }, { label: tr("Days"), kind: "num" }, { label: tr("Amount"), kind: "money" }], rows: rows.map((c) => [c.customer.name, c.plate ?? "", c.ageDays, c.balancePaise]), total: [tr("Total"), "", null, a.totalPaise] },
  ];
}
export function jobTables(j: JobsReport, whole: Range, tr: Tr): BookTable[] {
  const bars = jobBars(j, whole);
  return [
    { title: byMonth(whole) && j.months?.length ? tr("Jobs each month") : tr("Jobs each week"), cols: [{ label: byMonth(whole) ? tr("Month") : tr("Dates"), kind: "text" }, { label: tr("Full jobs"), kind: "num" }, { label: tr("Quick jobs"), kind: "num" }, { label: tr("Total"), kind: "num" }], rows: bars.map((b) => [b.from ? rangeShort(b, tr) : b.label, b.full, b.quick, b.jobs]), total: [tr("Total"), j.full, j.quick, j.done], graph: { kind: "stack", series: [{ col: 1, color: INK.full }, { col: 2, color: INK.quick }] } },
    { title: tr("Work done by each mechanic"), cols: [{ label: tr("Mechanic"), kind: "text" }, { label: tr("Full jobs"), kind: "num" }, { label: tr("Quick jobs"), kind: "num" }, { label: tr("Total"), kind: "num" }, { label: tr("Days present"), kind: "num" }, { label: tr("Days marked"), kind: "num" }], rows: j.mechanics.map((m) => [m.name, m.full, m.quick, m.total, m.daysPresent, m.daysMarked]), graph: { kind: "bar", series: [{ col: 1, color: INK.full }, { col: 2, color: INK.quick }] } },
  ];
}
export function stockTables(s: StockReport, tr: Tr): BookTable[] {
  const out: BookTable[] = [];
  if (s.valuePaise !== undefined) out.push({ title: tr("Money lying in stock"), note: tr("As it is today"), cols: [{ label: tr("Group"), kind: "text" }, { label: tr("Value"), kind: "money" }], rows: s.groups.map((g) => [g.group, g.valuePaise ?? 0]), total: [tr("Total"), s.valuePaise], graph: { kind: "bar", series: [{ col: 1, color: INK.plain }] } });
  out.push({ title: tr("Buy these soon"), cols: [{ label: tr("Part"), kind: "text" }, { label: tr("Left"), kind: "num" }, { label: tr("Minimum"), kind: "num" }, { label: tr("Lasts for"), kind: "text" }, { label: tr("Supplier"), kind: "text" }], rows: s.low.map((p) => [p.name, p.onHand, p.min, lastsText(p.lastsDays, tr), p.supplier ?? ""]) });
  if (s.slowValuePaise !== undefined) out.push({ title: tr("Not sold in 90 days"), cols: [{ label: tr("Part"), kind: "text" }, { label: tr("Left"), kind: "num" }, { label: tr("Value"), kind: "money" }, { label: tr("Last sold"), kind: "text" }], rows: s.slow.map((p) => [p.name, p.onHand, p.valuePaise ?? 0, p.lastSold ? fmtDate(p.lastSold) : ""]), total: [tr("Total"), null, s.slowValuePaise] });
  return out;
}
export const oneBook = (title: string, subtitle: string, garage: string, file: string, sheets: BookSheet[]): Book => ({ title, subtitle, garage, file, sheets });
