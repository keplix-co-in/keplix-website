"use client";
import { useState, type ReactNode } from "react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useT, tk } from "@/lib/i18n";
import { api } from "@/lib/api";
import { apiC } from "@/lib/groupE";
import type { SalesExtra } from "@/lib/team";
import { team2 } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { periodRange, rangeLong, rangeShort, type PeriodKey, type Range } from "@/lib/reportPeriod";
import { reportBook, share, type ReportData } from "@/lib/reportFile";
import { ErrorState, Loading, NoAccess } from "@/components/ui";
import { dur } from "@/components/reports";
import { DownloadMenu } from "@/components/DownloadMenu";
import { PeriodMenu } from "@/components/report/PeriodMenu";
import { KeptHero, ProfitSection, SalesSection, UdhaarSection } from "@/components/report/money";
import { CustomersSection, JobsSection, StockSection, type Care } from "@/components/report/work";

const NAV = [["profit", tk("Profit")], ["sales", tk("Sales")], ["udhaar", tk("Udhaar")], ["jobs", tk("Jobs and mechanics")], ["stock", tk("Stock")], ["customers", tk("Customers")]] as const;

function Tile({ k, v, note, tone }: { k: string; v: ReactNode; note?: string; tone?: "good" | "bad" }) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-5">
      <span className="text-sm text-ink-2">{k}</span>
      <span className="font-heading text-[30px] font-bold leading-tight tabular-nums">{v}</span>
      {note && <span className={`text-[13px] font-semibold ${tone === "good" ? "text-[#15803d]" : tone === "bad" ? "text-[#b42318]" : "text-muted"}`}>{note}</span>}
    </div>
  );
}

/** One part of the page. It loads and fails on its own, so one slow or broken report never hides the others. */
function Load<T>({ q, what, children }: { q: UseQueryResult<T>; what: string; children: (d: T) => ReactNode }) {
  if (q.data) return <>{children(q.data)}</>;
  if (q.error) return <ErrorState what={what} error={q.error} onRetry={() => q.refetch()} />;
  return <Loading />;
}

/**
 * Reports: the whole garage on one page for one set of dates.
 * Owner sees everything. Accountant sees all money but not profit per job. Manager sees jobs and stock without any rupee figure.
 * The server checks the same permissions again; hiding a part here only avoids asking for it.
 */
export default function Reports() {
  const tr = useT(); const me = useMe(); const can = useCan();
  const [key, setKey] = useState<PeriodKey>("month"); const [range, setRange] = useState<Range>(() => periodRange("month"));
  const owner = me.data?.role.key === "owner";
  const allowed = can(["reports.view", "stock.edit"]);
  const see = {
    profit: can("money.view") && can("reports.view"), low: owner && can("money.view"), sales: can("reports.view"), udhaar: can("reports.view"),
    jobs: allowed && can(["reports.view", "jobs.view_all"]), stock: allowed, customers: can("money.view") && can("reports.view"), care: can("appointments.manage"),
  };
  const { from, to } = range;
  const kept = useQuery({ queryKey: ["report", "kept", from, to], queryFn: () => team2.kept(range), enabled: see.profit });
  const low = useQuery({ queryKey: ["report", "low", from, to], queryFn: () => team2.profit({ from, to, limit: 5 }), enabled: see.low });
  const sales = useQuery({ queryKey: ["report", "sales", from, to], queryFn: () => api.salesReport(range) as Promise<Awaited<ReturnType<typeof api.salesReport>> & SalesExtra>, enabled: see.sales });
  const ageing = useQuery({ queryKey: ["udhaar", "ageing"], queryFn: () => api.ageingReport(), enabled: see.udhaar });
  const jobs = useQuery({ queryKey: ["report", "jobs", from, to], queryFn: () => api.jobsReport(range), enabled: see.jobs });
  const stock = useQuery({ queryKey: ["report", "stock", from, to], queryFn: () => api.stockReport(range), enabled: see.stock });
  const customers = useQuery({ queryKey: ["report", "customers", from, to], queryFn: () => team2.customers(undefined, range), enabled: see.customers });
  const careOn = see.customers && see.care;
  const reviews = useQuery({ queryKey: ["reviews"], queryFn: apiC.reviews, enabled: careOn });
  const complaints = useQuery({ queryKey: ["complaints"], queryFn: apiC.complaints, enabled: careOn });
  const reminders = useQuery({ queryKey: ["reminders"], queryFn: apiC.reminders, enabled: careOn });

  if (me.isLoading) return <Loading />;
  if (!allowed) return <NoAccess need={tr("View reports")} person={me.data?.user.name} role={me.data?.role.name} />;

  const prevRange = kept.data?.prev ?? sales.data?.prev; const prev = prevRange ? rangeShort(prevRange, tr) : tr("the dates before");
  const wholeMonth = !/\d/.test(rangeShort(range, tr)); const name = wholeMonth ? `${rangeShort(range, tr)} ${to.slice(0, 4)}` : rangeLong(range, tr);
  const s = sales.data; const j = jobs.data;
  const pct = s && s.prev.billedPaise > 0 ? ((s.billedPaise - s.prev.billedPaise) / s.prev.billedPaise) * 100 : null;
  const more = (n: number) => (n === 0 ? tr("Same as {a}", { a: prev }) : n > 0 ? tr("{a} more than {b}", { a: n, b: prev }) : tr("{a} less than {b}", { a: -n, b: prev }));
  const inRange = (d: unknown) => { const x = new Date(String(d)).getTime(); return x >= Date.parse(`${from}T00:00:00+05:30`) && x <= Date.parse(`${to}T23:59:59+05:30`); };
  const care: Care = {};
  if (reviews.data) care.rating = { avg: reviews.data.tiles.avg ?? null, count: reviews.data.tiles.received ?? 0 };
  if (complaints.data) { const mine = (complaints.data.rows as { status: string; createdAt: string }[]).filter((c) => inRange(c.createdAt)); care.complaints = { total: mine.length, open: mine.filter((c) => c.status !== "Resolved").length }; }
  if (reminders.data) care.due = (reminders.data.tiles.overdue ?? 0) + (reminders.data.tiles.week ?? 0);

  const wanted = [[see.profit, kept], [see.low, low], [see.sales, sales], [see.udhaar, ageing], [see.jobs, jobs], [see.stock, stock], [see.customers, customers]] as const;
  // a file with a part missing would look complete, so wait until everything this person may see is here
  const ready = wanted.every(([on, q]) => !on || !!q.data);
  const data: ReportData = {
    kept: see.profit ? kept.data : undefined, low: see.low ? low.data?.rows : undefined, sales: see.sales ? s : undefined, ageing: see.udhaar ? ageing.data : undefined,
    jobs: see.jobs ? j : undefined, stock: see.stock ? stock.data : undefined, customers: see.customers ? customers.data : undefined,
  };
  const nav = NAV.filter(([k]) => see[k]);
  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1"><h1 className="font-heading text-[32px] font-bold leading-tight tracking-[-0.025em]!">{tr("Reports")}</h1><p className="text-[15px] text-ink-2">{tr("{a}, compared with {b}", { a: rangeLong(range, tr), b: prev })}</p></div>
        <div className="flex flex-wrap items-start gap-2.5">
          <PeriodMenu value={key} range={range} name={name} onPick={(k, r) => { setKey(k); setRange(r); }} />
          <DownloadMenu disabled={!ready} book={() => reportBook(data, range, me.data?.garage.name ?? "", tr)} />
        </div>
      </div>
      <nav aria-label={tr("Parts of this page")} className="sticky top-0 z-20 -mx-1 flex gap-2 overflow-x-auto bg-paper px-1 py-2 print:hidden">
        {nav.map(([k, l]) => <a key={k} href={`#${k}`} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-line-strong bg-card px-4 text-[15px] font-semibold hover:bg-sunken">{tr(l)}</a>)}
      </nav>

      {see.profit && <Load q={kept} what={tr("the profit figures")}>{(p) => <KeptHero p={p} title={{ month: wholeMonth, name: rangeShort(range, tr) }} />}</Load>}

      {(see.sales ? s : j) && (
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-4">
          {s && see.sales ? <>
            <Tile k={tr("Billed, with GST")} v={formatPaise(s.billedPaise)} note={pct === null ? undefined : Math.abs(pct) < 0.05 ? tr("Same as {a}", { a: prev }) : pct > 0 ? tr("{a} more than {b}", { a: `${pct.toFixed(1)}%`, b: prev }) : tr("{a} less than {b}", { a: `${(-pct).toFixed(1)}%`, b: prev })} tone={pct !== null && pct <= -0.05 ? "bad" : "good"} />
            <Tile k={tr("Money received")} v={formatPaise(s.collectedPaise)} note={tr("Bills of these dates and older ones")} />
            <Tile k={tr("Given on udhaar")} v={formatPaise(s.unpaidPaise)} note={s.billedPaise > 0 ? tr("{a}% of what you billed", { a: share(s.unpaidPaise, s.billedPaise) }) : undefined} tone={s.unpaidPaise > 0 ? "bad" : undefined} />
            {j && <Tile k={tr("Jobs done")} v={j.done} note={more(j.done - j.prevDone)} tone={j.done >= j.prevDone ? "good" : "bad"} />}
          </> : j && <>
            <Tile k={tr("Jobs done")} v={j.done} note={more(j.done - j.prevDone)} tone={j.done >= j.prevDone ? "good" : "bad"} />
            <Tile k={tr("Open right now")} v={j.open} note={tr("{a} waiting for a bill", { a: j.openByStatus.find((o) => o.status === "ready")?.jobs ?? 0 })} />
            <Tile k={tr("Average full job")} v={j.full ? dur(j.avgFullDays, j.avgFullMins, tr) : "—"} note={tr("From check-in to handover")} />
            {stock.data && <Tile k={tr("Parts running low")} v={stock.data.lowCount} note={tr("{a} finished", { a: stock.data.outCount })} tone={stock.data.outCount ? "bad" : undefined} />}
          </>}
        </div>
      )}

      {see.profit && kept.data && <ProfitSection p={kept.data} low={see.low ? low.data?.rows : undefined} lowPct={15} />}
      {see.low && low.error && <ErrorState what={tr("the jobs that earned the least")} error={low.error} onRetry={() => low.refetch()} />}
      {see.sales && <Load q={sales} what={tr("the sales report")}>{(d) => <SalesSection key={`${from}${to}`} s={d} range={range} />}</Load>}
      {see.udhaar && <Load q={ageing} what={tr("the udhaar list")}>{(d) => <UdhaarSection a={d} live={to === todayIST()} />}</Load>}
      {see.jobs && <Load q={jobs} what={tr("the jobs report")}>{(d) => <JobsSection j={d} range={range} />}</Load>}
      {see.stock && <Load q={stock} what={tr("the stock report")}>{(d) => <StockSection s={d} />}</Load>}
      {see.customers && <Load q={customers} what={tr("the customer report")}>{(d) => <CustomersSection c={d} care={care} />}</Load>}
    </div>
  );
}
