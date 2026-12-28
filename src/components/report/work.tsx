"use client";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { fmtQty } from "@/lib/dates";
import type { JobsReport, StockReport } from "@/lib/api";
import type { CustRow } from "@/lib/team2";
import { byMonth, rangeShort, type Range } from "@/lib/reportPeriod";
import { INK, jobBars, lastsText } from "@/lib/reportFile";
import { Legend, LieBars, PlainTable, SplitBar, TableFold, VBars } from "@/components/reportCharts";
import { Line, MoreLink, Panel, Quiet, Section, Tag } from "@/components/report/parts";
import { dur } from "@/components/reports";

export function JobsSection({ j, range }: { j: JobsReport; range: Range }) {
  const tr = useT(); const bars = jobBars(j, range); const monthly = byMonth(range) && !!j.months?.length;
  const title = monthly ? tr("Jobs each month") : tr("Jobs each week"); const name = (b: (typeof bars)[number]) => (b.from ? rangeShort(b, tr) : b.label);
  const kinds = (f: number, q: number) => tr("{a} full, {b} quick", { a: f, b: q });
  const fast = j.mechanics.filter((m) => m.full > 0 && m.membershipId && m.membershipId !== "none" && m.name !== "Not assigned").sort((x, y) => x.avgFullMins - y.avgFullMins);
  const most = Math.max(1, ...j.mechanics.map((m) => m.total)); const team = j.mechanics.filter((m) => m.total > 0 || m.daysPresent > 0);
  return (
    <Section id="jobs" title={tr("Jobs and mechanics")} note={kinds(j.full, j.quick)}>
      <Panel title={title} note={j.quick > 0 ? tr("A quick job takes {a} on average", { a: dur(0, j.avgQuickMins, tr) }) : undefined} action={<MoreLink href="/app/reports/jobs">{tr("More detail")}</MoreLink>}>
        {j.done === 0 ? <Quiet>{tr("No jobs closed in these dates.")}</Quiet> : <>
          <VBars label={title} mode="stack" bars={bars.map((b, i) => ({ key: b.from || String(i), label: b.label, say: `${name(b)}: ${kinds(b.full, b.quick)}`, top: String(b.jobs), values: [{ v: b.full, color: INK.full }, { v: b.quick, color: INK.quick }] }))} />
          <Legend items={[{ label: tr("Full job, {a}", { a: j.full }), color: INK.full }, { label: tr("Quick job, {a}", { a: j.quick }), color: INK.quick }]} />
          <TableFold><PlainTable label={title} cols={[{ label: monthly ? tr("Month") : tr("Dates") }, { label: tr("Full jobs"), right: true }, { label: tr("Quick jobs"), right: true }, { label: tr("Total"), right: true }]} rows={bars.map((b, i) => ({ key: b.from || String(i), cells: [name(b), b.full, b.quick, b.jobs] }))} total={[tr("Total"), j.full, j.quick, j.done]} /></TableFold>
        </>}
      </Panel>
      <Panel title={tr("Work done by each mechanic")} note={fast.length > 1 ? tr("{a} finishes a full job fastest", { a: fast[0]!.name }) : undefined}>
        {team.length === 0 ? <Quiet>{tr("No jobs closed in these dates.")}</Quiet> : team.map((m) => (
          <div key={m.membershipId || m.name} className="flex flex-col gap-1.5">
            <span className="flex flex-wrap items-baseline justify-between gap-x-3 text-[15px]"><span className="font-semibold">{m.name === "Not assigned" ? tr("Not assigned") : m.name}</span><span className="text-sm">{m.total === 1 ? tr("1 job") : tr("{a} jobs", { a: m.total })}{m.full > 0 && `, ${tr("{a} each full job", { a: dur(m.avgFullDays, m.avgFullMins, tr) })}`}</span></span>
            <span style={{ width: `${Math.max(2, (m.total / most) * 100)}%` }}><SplitBar height={14} label={`${m.name}: ${kinds(m.full, m.quick)}`} parts={[{ key: "f", label: tr("Full jobs"), v: m.full, color: INK.full }, { key: "q", label: tr("Quick jobs"), v: m.quick, color: INK.quick }]} /></span>
            <span className="text-sm text-muted">{kinds(m.full, m.quick)}</span>
          </div>
        ))}
      </Panel>
    </Section>
  );
}

export function StockSection({ s }: { s: StockReport }) {
  const tr = useT(); const worth = s.valuePaise !== undefined; const groups = [...s.groups].filter((g) => (g.valuePaise ?? 0) > 0).sort((a, b) => (b.valuePaise ?? 0) - (a.valuePaise ?? 0));
  const low = [...s.low].sort((a, b) => (a.lastsDays ?? 9999) - (b.lastsDays ?? 9999)); const slow = s.slow;
  return (
    <Section id="stock" title={tr("Stock")} note={tr("As it is today")}>
      <Panel title={tr("Money lying in stock")}>
        {worth ? <>
          <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-heading text-[30px] font-bold tabular-nums">{formatPaise(s.valuePaise!)}</span><span className="text-sm text-muted">{tr("in {a} parts", { a: s.partCount })}</span></p>
          {groups.length > 0 && <LieBars rows={groups.slice(0, 6).map((g) => ({ key: g.group, label: g.group, right: formatPaise(g.valuePaise ?? 0), v: g.valuePaise ?? 0, color: INK.plain }))} />}
        </> : <Quiet>{tr("{a} parts in stock. Your role does not show stock value.", { a: s.partCount })}</Quiet>}
      </Panel>
      <Panel title={tr("Buy these soon")} note={s.lowCount > 0 ? tr("{a} low, {b} finished", { a: s.lowCount, b: s.outCount }) : undefined} action={s.lowCount > 5 ? <MoreLink href="/app/reports/stock">{tr("See all {a}", { a: s.lowCount })}</MoreLink> : undefined}>
        {low.length === 0 ? <Quiet>{tr("No part is running low.")}</Quiet> : <PlainTable label={tr("Buy these soon")} cols={[{ label: tr("Part") }, { label: tr("Left"), right: true }, { label: tr("Lasts for") }]} rows={low.slice(0, 5).map((p) => ({ key: p.id, cells: [p.name, fmtQty(p.onHand), p.onHand <= 0 ? <Tag key="t" tone="red">{tr("Finished")}</Tag> : p.lastsDays ? <Tag key="t" tone="amber">{lastsText(p.lastsDays, tr)}</Tag> : <Tag key="t" tone="grey">{tr("Below {a}", { a: fmtQty(p.min) })}</Tag>] }))} />}
      </Panel>
      {s.slowValuePaise !== undefined && (
        <Panel title={tr("Not sold in 90 days")} note={slow.length ? tr("{a} is stuck. Return them or give a discount.", { a: formatPaise(s.slowValuePaise) }) : undefined} action={slow.length > 5 ? <MoreLink href="/app/reports/stock">{tr("See all {a}", { a: slow.length })}</MoreLink> : undefined}>
          {slow.length === 0 ? <Quiet>{tr("Everything in stock has sold in the last 90 days.")}</Quiet> : <PlainTable label={tr("Not sold in 90 days")} cols={[{ label: tr("Part") }, { label: tr("Left"), right: true }, { label: tr("Value"), right: true }]} rows={slow.slice(0, 5).map((p) => ({ key: p.id, cells: [p.name, fmtQty(p.onHand), formatPaise(p.valuePaise ?? 0)] }))} total={[tr("Total"), "", formatPaise(s.slowValuePaise)]} />}
        </Panel>
      )}
    </Section>
  );
}

export interface Care { rating?: { avg: number | null; count: number }; complaints?: { total: number; open: number }; due?: number }
export function CustomersSection({ c, care }: { c: { period?: { newCustomers: number; returning: number }; top: CustRow[] }; care: Care }) {
  const tr = useT(); const p = c.period ?? { newCustomers: 0, returning: 0 }; const all = p.newCustomers + p.returning;
  return (
    <Section id="customers" title={tr("Customers")} note={all === 1 ? tr("1 person came in these dates") : tr("{a} people came in these dates", { a: all })}>
      <Panel title={tr("New and returning")} action={<MoreLink href="/app/reports/customers">{tr("More detail")}</MoreLink>}>
        <LieBars rows={[{ key: "r", label: tr("Came back again"), right: tr("{a} of {b}", { a: p.returning, b: all }), v: p.returning, color: INK.full }, { key: "n", label: tr("New customers"), right: tr("{a} of {b}", { a: p.newCustomers, b: all }), v: p.newCustomers, color: INK.quick }]} />
        <div>
          {care.rating && <Line k={care.rating.count === 1 ? tr("Rating from 1 review") : tr("Rating from {a} reviews", { a: care.rating.count })} v={care.rating.avg === null ? tr("None yet") : tr("{a} out of 5", { a: care.rating.avg })} />}
          {care.complaints && <Line k={tr("Complaints")} v={care.complaints.total === 0 ? tr("None") : tr("{a}, {b} still open", { a: care.complaints.total, b: care.complaints.open })} />}
          {care.due !== undefined && <Line k={tr("Service due now")} v={<Link href="/app/reminders" className="font-semibold underline underline-offset-4">{care.due === 1 ? tr("1 car") : tr("{a} cars", { a: care.due })}</Link>} />}
        </div>
      </Panel>
      <Panel title={tr("Who spends the most")} note={tr("Last 12 months, with GST")}>
        {c.top.length === 0 ? <Quiet>{tr("No bills yet.")}</Quiet> : <LieBars rows={c.top.slice(0, 5).map((r) => ({ key: r.customer.id, label: <Link href={`/app/customers/${r.customer.id}`} className="underline-offset-4 hover:underline">{r.customer.name}</Link>, right: formatPaise(r.spentPaise), v: r.spentPaise, color: INK.plain }))} />}
      </Panel>
    </Section>
  );
}
