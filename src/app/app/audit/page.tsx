"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { teamApi, type AuditKind } from "@/lib/team";
import { useCan, useMe } from "@/hooks/useMe";
import { about, byWhom, change, sentence } from "@/lib/auditText";
import { todayIST } from "@/lib/dates";
import { Button, EmptyState, ErrorState, Field, Loading, NoAccess, PageHeader, Select } from "@/components/ui";
import { downloadCsv } from "@/components/reports";

const KINDS: [AuditKind | "all", string][] = [["all", tk("All actions")], ["money", tk("Money and discounts")], ["staff", tk("Roles and staff")], ["settings", tk("Garage settings")], ["payments", tk("Payments confirmed")], ["logins", tk("Logins")]];
const RANGE: [string, string][] = [["7", tk("Last 7 days")], ["today", tk("Today")], ["30", tk("Last 30 days")], ["365", tk("This year")]];
const ist = (iso: string) => new Date(iso);
const dayLabel = (iso: string) => {
  const d = new Date(ist(iso).getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
  if (d === todayIST()) return tk("Today");
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
};
const timeLabel = (iso: string) => ist(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).replace(" am", " am").replace(" pm", " pm");

/** Audit log: who did what and when, filtered on the server. Entries are read only. */
export default function Audit() {
  const tr = useT();
  const can = useCan(); const me = useMe();
  const [who, setWho] = useState(""); const [kind, setKind] = useState<AuditKind | "all">("all"); const [range, setRange] = useState("7");
  const from = range === "today" ? todayIST() : new Date(new Date(`${todayIST()}T00:00:00Z`).getTime() - (Number(range) - 1) * 86400000).toISOString().slice(0, 10);
  const q = useInfiniteQuery({
    queryKey: ["audit", who, kind, range],
    queryFn: ({ pageParam }) => teamApi.audit({ person: who || undefined, kind: kind === "all" ? undefined : kind, from, limit: 50, before: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => (last.logs.length === 50 ? last.logs[last.logs.length - 1]!.createdAt : undefined),
    enabled: can("audit.view"),
  });
  if (!can("audit.view")) return <NoAccess need={tr("View audit log")} person={me.data?.user.name} role={me.data?.role.name} />;
  const logs = q.data?.pages.flatMap((p) => p.logs) ?? [];
  const people = q.data?.pages[0]?.people ?? [];
  const total = q.data?.pages[0]?.total ?? 0;
  const exportCsv = () => downloadCsv(`audit-log-${todayIST()}`, [["Time", "Day", "Who", "Role", "What they did", "About", "Before", "After"], ...logs.map((l) => { const c = change(l); return [timeLabel(l.createdAt), dayLabel(l.createdAt), byWhom(l) ?? "System", l.actor?.role ?? "", sentence(l.action), about(l), c?.before ?? "", c?.after ?? ""]; })]);
  const GRID = "grid grid-cols-[110px_minmax(0,1fr)_110px_minmax(0,1.4fr)_minmax(0,1.4fr)] gap-3";
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Audit log")} subtitle={tr("Who changed money, roles or settings, and when.")}>
        <Button variant="ghost" onClick={exportCsv} disabled={logs.length === 0}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>{tr("Export to Excel")}</Button>
      </PageHeader>
      <div className="flex flex-wrap items-end gap-3.5 rounded-2xl border border-line bg-card p-[18px]">
        <Field label={tr("Person")}><Select value={who} onChange={(e) => setWho(e.target.value)}><option value="">{tr("Everyone")}</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field>
        <Field label={tr("What happened")}><Select value={kind} onChange={(e) => setKind(e.target.value as AuditKind | "all")}>{KINDS.map(([v, l]) => <option key={v} value={v}>{tr(l)}</option>)}</Select></Field>
        <Field label={tr("Date")}><Select value={range} onChange={(e) => setRange(e.target.value)}>{RANGE.map(([v, l]) => <option key={v} value={v}>{tr(l)}</option>)}</Select></Field>
        <span aria-live="polite" className="ml-auto pb-3 text-sm font-semibold text-ink-2">{q.data ? tr("{a} of {b} entries", { a: logs.length, b: total }) : ""}</span>
      </div>
      {q.isLoading && <Loading />}
      {q.error && <ErrorState what={tr("the audit log")} error={q.error} onRetry={() => q.refetch()} />}
      {q.data && logs.length === 0 && <EmptyState title={tr("Nothing logged for these filters")} body={tr("Try a longer date range or choose everyone.")} />}
      {logs.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-line bg-card">
          <div className="overflow-x-auto"><div role="table" aria-label={tr("Audit log")} style={{ minWidth: 900 }}>
            <div role="row" className={`${GRID} bg-sunken px-3.5 py-2 text-xs font-[650] uppercase tracking-[0.06em] text-ink-2`}><span role="columnheader">{tr("Time")}</span><span role="columnheader">{tr("Who")}</span><span role="columnheader">{tr("Role")}</span><span role="columnheader">{tr("What they did")}</span><span role="columnheader">{tr("Before → after")}</span></div>
            {logs.map((l) => { const c = change(l, tr); return (
              <div key={l.id} role="row" className={`${GRID} items-start border-t border-line-soft px-3.5 py-3 text-[15px]`}>
                <span role="cell" className="flex flex-col"><span className="font-semibold tabular-nums">{timeLabel(l.createdAt)}</span><span className="text-[13px] text-muted">{tr(dayLabel(l.createdAt))}</span></span>
                <span role="cell" className="font-semibold">{byWhom(l) ?? tr("System")}</span>
                <span role="cell"><span className="rounded-full bg-chip px-2.5 py-[3px] text-xs font-[650] text-[#4a443b]">{l.actor?.role || byWhom(l) || tr("System")}</span></span>
                <span role="cell" className="flex flex-col"><span className="font-semibold">{tr(sentence(l.action))}</span><span className="text-[13px] text-ink-2">{about(l, tr)}</span></span>
                <span role="cell" className="flex flex-wrap items-center gap-1.5 text-sm">{c ? <>{c.before && <span className="rounded-md bg-bad-soft px-2 py-0.5 text-bad-ink">{c.before}</span>}{c.before && c.after && <span aria-hidden>→</span>}{c.after && <span className="rounded-md bg-[#d8f3e1] px-2 py-0.5 text-[#135c32]">{c.after}</span>}</> : <span className="text-muted">{tr("No value changed")}</span>}</span>
              </div>); })}
          </div></div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-3.5 py-3 text-[13px] text-muted"><span>{tr("Entries cannot be edited or deleted, by anyone, including you.")}</span><span className="rounded-full bg-chip px-2.5 py-[3px] font-[650] text-[#4a443b]">{tr("Kept for 2 years")}</span></div>
        </section>
      )}
      {q.hasNextPage && <Button variant="ghost" className="self-center" disabled={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>{q.isFetchingNextPage ? tr("Loading…") : tr("Show older entries")}</Button>}
    </div>
  );
}
