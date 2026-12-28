"use client";
import Link from "next/link";
import { useState } from "react";
import { useT } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import type { AgeingReport, SalesReport } from "@/lib/api";
import type { SalesExtra } from "@/lib/team";
import type { ProfitReport, ProfitRow } from "@/lib/team2";
import { byMonth, outOf100, rangeShort, type Range } from "@/lib/reportPeriod";
import { AGE, INK, costRows, earnRows, monthLabel, payRows, salesBars, share } from "@/lib/reportFile";
import { Legend, LieBars, PlainTable, SplitBar, TableFold, VBars } from "@/components/reportCharts";
import { Line, MoreLink, Panel, Quiet, Section, Tag } from "@/components/report/parts";

type Tr = ReturnType<typeof useT>;
export const against = (cur: number, prev: number, name: string, tr: Tr) => (cur === prev ? tr("Same as {a}", { a: name }) : cur > prev ? tr("{a} more than {b}", { a: formatPaise(cur - prev), b: name }) : tr("{a} less than {b}", { a: formatPaise(prev - cur), b: name }));

/** The answer first: what stayed with the garage, and where every ₹100 of sales went. */
export function KeptHero({ p, title }: { p: ProfitReport; title: { month: boolean; name: string } }) {
  const tr = useT(); const loss = p.keptPaise < 0; const costs = costRows(p);
  const parts = loss ? costs : [...costs, { key: "kept", label: "You kept", color: "#f0692f", paise: p.keptPaise }];
  const each = outOf100(parts.map((x) => x.paise)); const prev = rangeShort(p.prev, tr);
  const none = p.salesPaise === 0 && parts.every((x) => x.paise === 0);
  return (
    <section aria-labelledby="kept-h" className="flex flex-wrap gap-x-10 gap-y-7 rounded-[20px] bg-[#17140f] p-5 text-white sm:p-7">
      <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
        <h2 id="kept-h" className="font-sans! text-base font-semibold tracking-normal! text-[#d9d2c5]">{loss ? tr("You spent more than you sold") : title.month ? tr("What you kept in {a}", { a: title.name }) : tr("What you kept, {a}", { a: title.name })}</h2>
        <p className="font-heading text-[50px] font-bold leading-none tracking-[-0.03em] tabular-nums sm:text-[60px]">{loss ? `−${formatPaise(-p.keptPaise)}` : formatPaise(p.keptPaise)}</p>
        <p className="max-w-[44ch] text-[15px] text-[#d9d2c5]">{none ? tr("No sales or expenses in these dates yet.") : `${against(p.keptPaise, p.prev.keptPaise, prev, tr)}. ${tr("This is after parts, salaries and expenses, before income tax.")}`}</p>
        <p className="max-w-[52ch] text-[13px] text-[#b3ab9e]">{tr("Salaries count in the month they are paid.")}{p.writtenOffPaise > 0 && ` ${tr("Other expenses include {a} of udhaar you gave up.", { a: formatPaise(p.writtenOffPaise) })}`}{p.costMissingCount > 0 && ` ${p.costMissingCount === 1 ? tr("1 part used has no buying price, so the real figure is lower.") : tr("{a} parts used have no buying price, so the real figure is lower.", { a: p.costMissingCount })}`}</p>
      </div>
      {!none && (
        <div className="flex min-w-0 flex-[1.4_1_360px] flex-col gap-4">
          <h3 className="font-sans! text-base font-semibold tracking-normal! text-[#d9d2c5]">{loss ? tr("Where every ₹100 you spent went") : tr("Where every ₹100 of sales went")}</h3>
          <SplitBar height={34} label={parts.map((x, i) => `${tr(x.label)} ₹${each[i]}`).join(", ")} parts={parts.map((x) => ({ key: x.key, label: tr(x.label), v: x.paise, color: x.color }))} />
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3.5 sm:grid-cols-4">
            {parts.map((x, i) => <li key={x.key} className="flex flex-col gap-0.5"><span className="flex items-center gap-2 text-sm text-[#d9d2c5]"><span aria-hidden className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: x.color }} />{tr(x.label)}</span><span className="font-heading text-[22px] font-bold tabular-nums">₹{each[i]}</span><span className="text-sm tabular-nums text-[#b3ab9e]">{formatPaise(x.paise)}</span></li>)}
          </ul>
          <p className="text-[13px] text-[#b3ab9e]">{tr("Sales before GST: {a}. Rounded to the nearest rupee.", { a: formatPaise(p.salesPaise) })}</p>
        </div>
      )}
    </section>
  );
}

export function ProfitSection({ p, low, lowPct }: { p: ProfitReport; low?: ProfitRow[]; lowPct?: number }) {
  const tr = useT(); const last = p.months[p.months.length - 1]?.month ?? "";
  const [pick, setPick] = useState(""); const at = Math.max(0, p.months.findIndex((m) => m.month === (pick || last)));
  const cur = p.months[at]; const before = p.months[at - 1];
  const rows = earnRows(p); const otherPay = p.salariesPaise - p.mechanicSalariesPaise;
  const keeps = rows.filter((r) => r.sold > 0);
  return (
    <Section id="profit" title={tr("Profit")} note={tr("What was left after every cost")}>
      <Panel title={tr("Profit each month")} note={tr("Touch a month to see it")}>
        {cur && <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-heading text-[30px] font-bold tabular-nums">{formatPaise(cur.keptPaise)}</span><span className="text-sm text-muted">{monthLabel(cur.month)}{before && `, ${against(cur.keptPaise, before.keptPaise, monthLabel(before.month).slice(0, 3), tr)}`}</span></p>}
        <VBars label={tr("Profit each month")} height={170} selected={cur?.month} onSelect={setPick} bars={p.months.map((m) => ({ key: m.month, label: monthLabel(m.month).slice(0, 3), say: `${monthLabel(m.month)}: ${formatPaise(m.keptPaise)}`, values: [{ v: m.keptPaise, color: m.month === cur?.month ? INK.billed : INK.soft }] }))} />
        <TableFold><PlainTable label={tr("Profit each month")} cols={[{ label: tr("Month") }, { label: tr("Sales before GST"), right: true }, { label: tr("You kept"), right: true }]} rows={p.months.map((m) => ({ key: m.month, cells: [monthLabel(m.month), formatPaise(m.salesPaise), formatPaise(m.keptPaise)] }))} /></TableFold>
      </Panel>
      <Panel title={tr("What earns for you")} note={keeps.length ? keeps.map((r) => (r.key === "labour" ? tr("Labour keeps ₹{a} of every ₹100.", { a: share(r.left, r.sold) }) : tr("Parts keep ₹{a}.", { a: share(r.left, r.sold) }))).join(" ") : undefined}>
        {rows.map((r) => (
          <div key={r.key} className="flex flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-3 text-[15px]"><span className="font-semibold">{tr(r.label)}</span><span className="tabular-nums">{tr("{a} sold", { a: formatPaise(r.sold) })}</span></span>
            <SplitBar height={22} label={`${tr("Left with you")} ${formatPaise(r.left)}, ${tr("Cost")} ${formatPaise(r.cost)}`} parts={[{ key: "l", label: tr("Left with you"), v: r.left, color: INK.billed }, { key: "c", label: tr("Cost"), v: r.cost, color: INK.soft }]} />
            <span className="text-sm text-muted">{r.key === "labour" ? tr("{a} left ({b}%) after {c} mechanics' salaries", { a: formatPaise(r.left), b: share(r.left, r.sold), c: formatPaise(r.cost) }) : tr("{a} left ({b}%) after {c} parts cost", { a: formatPaise(r.left), b: share(r.left, r.sold), c: formatPaise(r.cost) })}</span>
          </div>
        ))}
        <Legend items={[{ label: tr("Left with you"), color: INK.billed }, { label: tr("Cost"), color: INK.soft }]} />
        <div>
          <Line k={tr("Left from labour and parts")} v={formatPaise(rows.reduce((s, r) => s + r.left, 0))} />
          {p.otherSalesPaise !== 0 && <Line k={tr("Other sales")} v={formatPaise(p.otherSalesPaise)} />}
          {otherPay !== 0 && <Line k={tr("Other salaries")} v={`−${formatPaise(otherPay)}`} />}
          <Line k={tr("Other expenses")} v={`−${formatPaise(p.otherExpensesPaise)}`} />
          <Line strong k={tr("What you kept")} v={formatPaise(p.keptPaise)} />
        </div>
      </Panel>
      {low && (
        <Panel wide title={tr("Jobs that earned the least")} note={tr("Anything below {a}% is marked low. Only the owner can see this.", { a: lowPct ?? 15 })} action={<MoreLink href="/app/reports/profit">{tr("All jobs")}</MoreLink>}>
          {low.length === 0 ? <Quiet>{tr("No jobs billed in these dates.")}</Quiet> : <PlainTable label={tr("Jobs that earned the least")} cols={[{ label: tr("Job") }, { label: tr("Car") }, { label: tr("Work") }, { label: tr("Billed"), right: true }, { label: tr("Left with you"), right: true }, { label: tr("Margin"), right: true }]}
            rows={low.map((r) => ({ key: r.jobId, cells: [<Link key="j" href={`/app/jobs/${r.jobId}`} className="font-semibold underline underline-offset-4">#{r.number}</Link>, `${r.plate} ${r.car}`.trim(), r.type, formatPaise(r.billedPaise), formatPaise(r.profitPaise), <Tag key="m" tone={r.low ? "red" : "grey"}>{r.low ? tr("Low, {a}%", { a: r.marginPct }) : `${r.marginPct}%`}</Tag>] }))} />}
        </Panel>
      )}
    </Section>
  );
}

export function SalesSection({ s, range }: { s: SalesReport & SalesExtra; range: Range }) {
  const tr = useT(); const bars = salesBars(s, range); const monthly = byMonth(range);
  const best = bars.reduce((m, b, i) => (b.billed > (bars[m]?.billed ?? 0) ? i : m), 0);
  const [pick, setPick] = useState(""); const found = bars.findIndex((b) => b.from === pick); const at = found >= 0 ? found : best; const cur = bars[at];
  const pay = payRows(s); const title = monthly ? tr("Billed and received each month") : tr("Billed and received each week");
  const name = (b: { from: string; to: string }) => rangeShort(b, tr);
  return (
    <Section id="sales" title={tr("Sales")} note={s.jobs === 1 ? tr("1 job, average bill {a}", { a: formatPaise(s.avgBillPaise) }) : tr("{a} jobs, average bill {b}", { a: s.jobs, b: formatPaise(s.avgBillPaise) })}>
      <Panel title={title} action={<MoreLink href="/app/reports/sales">{tr("More detail")}</MoreLink>} note={s.billedPaise > 0 && cur ? (monthly ? tr("The best month was {a}", { a: name(bars[best]!) }) : tr("The best week was {a}", { a: name(bars[best]!) })) : undefined}>
        {s.billedPaise === 0 && s.collectedPaise === 0 ? <Quiet>{tr("No bills or payments in these dates.")}</Quiet> : <>
          {cur && <p aria-live="polite" className="flex flex-wrap gap-x-4 gap-y-1 text-[15px]"><strong>{name(cur)}</strong><span className="tabular-nums">{tr("Billed")} {formatPaise(cur.billed)}</span><span className="tabular-nums">{tr("Received")} {formatPaise(cur.received)}</span></p>}
          <VBars label={title} selected={cur?.from} onSelect={setPick} bars={bars.map((b) => ({ key: b.from, label: b.label, say: `${name(b)}: ${tr("Billed")} ${formatPaise(b.billed)}, ${tr("Received")} ${formatPaise(b.received)}`, values: [{ v: b.billed, color: INK.billed }, { v: b.received, color: INK.received }] }))} />
          <Legend items={[{ label: tr("Billed"), color: INK.billed }, { label: tr("Received"), color: INK.received }]} />
          <TableFold><PlainTable label={title} cols={[{ label: monthly ? tr("Month") : tr("Dates") }, { label: tr("Billed"), right: true }, { label: tr("Received"), right: true }]} rows={bars.map((b) => ({ key: b.from, cells: [name(b), formatPaise(b.billed), formatPaise(b.received)] }))} total={[tr("Total"), formatPaise(s.billedPaise), formatPaise(s.collectedPaise)]} /></TableFold>
        </>}
      </Panel>
      <Panel title={tr("How the money came")} note={tr("Every bill of these dates, by how it was paid")}>
        {pay.length > 0 && <SplitBar height={22} label={pay.map((r) => `${tr(r.label)} ${formatPaise(r.paise)}`).join(", ")} parts={pay.map((r) => ({ key: r.key, label: tr(r.label), v: r.paise, color: r.color }))} />}
        <PlainTable label={tr("How the money came")} cols={[{ label: tr("How they paid") }, { label: tr("Amount"), right: true }, { label: tr("Share"), right: true }]} rows={pay.map((r) => ({ key: r.key, cells: [<span key="k" className="flex items-center gap-2"><span aria-hidden className="h-3 w-3 shrink-0 rounded-[3px]" style={{ background: r.color }} />{tr(r.label)}</span>, formatPaise(r.paise), `${share(r.paise, s.billedPaise)}%`] }))} total={[tr("Billed"), formatPaise(s.billedPaise), ""]} />
        <div><Line k={tr("Labour")} v={formatPaise(s.labourPaise)} /><Line k={tr("Parts")} v={formatPaise(s.partsPaise)} />{s.otherPaise > 0 && <Line k={tr("Other sales")} v={formatPaise(s.otherPaise)} />}<Line k={tr("GST you collected")} v={formatPaise(s.taxPaise)} /></div>
      </Panel>
    </Section>
  );
}

export function UdhaarSection({ a, live }: { a: AgeingReport; live: boolean }) {
  const tr = useT(); const rows = [...a.customers].sort((x, y) => y.ageDays - x.ageDays); const people = a.customers.length;
  return (
    <Section id="udhaar" title={tr("Udhaar")} note={live ? tr("Who owes you today") : tr("Who owes you today, not only from these dates")}>
      <Panel title={tr("How old is the money")}>
        <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-heading text-[30px] font-bold tabular-nums">{formatPaise(a.totalPaise)}</span><span className="text-sm text-muted">{people === 1 ? tr("from 1 person") : tr("from {a} people", { a: people })}</span></p>
        <LieBars rows={a.buckets.map((b) => ({ key: b.key, label: tr(AGE[b.key]?.label ?? b.label), note: b.customers === 0 ? tr("Nobody") : b.customers === 1 ? tr("1 person") : tr("{a} people", { a: b.customers }), right: formatPaise(b.totalPaise), v: b.totalPaise, color: AGE[b.key]?.color ?? INK.soft }))} />
      </Panel>
      <Panel title={tr("Who owes you")} note={rows.length ? tr("Oldest first") : undefined} action={rows.length ? <MoreLink href="/app/reports/udhaar">{tr("Send reminders")}</MoreLink> : undefined}>
        {rows.length === 0 ? <Quiet>{tr("Nobody owes you money.")}</Quiet> : <PlainTable label={tr("Who owes you")} cols={[{ label: tr("Customer") }, { label: tr("Since") }, { label: tr("Amount"), right: true }]} rows={rows.slice(0, 5).map((c) => ({ key: c.customer.id, cells: [c.customer.name, <Tag key="d" tone={c.ageDays > 30 ? "red" : c.ageDays > 15 ? "amber" : "grey"}>{c.ageDays === 1 ? tr("1 day") : tr("{a} days", { a: c.ageDays })}</Tag>, formatPaise(c.balancePaise)] }))} total={rows.length > 5 ? [<Link key="a" href="/app/reports/udhaar" className="underline underline-offset-4">{tr("See all {a}", { a: rows.length })}</Link>, "", formatPaise(a.totalPaise)] : [tr("Total"), "", formatPaise(a.totalPaise)]} />}
      </Panel>
    </Section>
  );
}
