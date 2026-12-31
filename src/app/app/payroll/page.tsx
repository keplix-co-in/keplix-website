"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { team2, monthName, nextMonth, prevMonth, type PayRow } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { monthIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { waLink } from "@/lib/team";
import { StaffAdvance } from "@/components/finance/StaffAdvance";
import { Button, DataTable, ErrorNote, ErrorState, Loading, NoAccess, PageHeader, StatTile, TileGrid } from "@/components/ui";

const MODES = [["upi", tk("UPI")], ["cash", tk("Cash")], ["bank", tk("Bank transfer")]] as const;

/** Salary sheet (Payroll board). Owner and Accountant only; the server refuses everyone else. */
export default function Payroll() {
  const tr = useT();
  const me = useMe(); const can = useCan(); const qc = useQueryClient();
  const locked = useLocked("payroll");
  const [month, setMonth] = useState(monthIST());
  const [mode, setMode] = useState<"upi" | "cash" | "bank">("upi");
  const [ask, setAsk] = useState<string | null>(null); // the person whose salary is about to be marked paid
  const owner = me.data?.role.key === "owner";
  const allowed = owner || me.data?.role.key === "accountant" || (can("money.view") && can("reports.view"));
  const q = useQuery({ queryKey: ["payroll", month], queryFn: () => team2.sheet(month), enabled: !!allowed });
  const pay = useMutation({ mutationFn: (id: string) => team2.pay(id, month, mode), onSuccess: () => { setAsk(null); void qc.invalidateQueries({ queryKey: ["payroll"] }); void qc.invalidateQueries({ queryKey: ["expenses"] }); } });
  if (me.isLoading) return <Loading />;
  if (!allowed) return <NoAccess need={tr("View the salary sheet")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what={tr("the salary sheet")} error={q.error} onRetry={() => q.refetch()} />;
  const s = q.data; const t = s.totals;
  const by = tr(MODES.find((m) => m[0] === mode)![1]);
  const asked = s.rows.find((r) => r.membershipId === ask && !r.paid);
  const toPay = s.rows.filter((r) => !r.paid && !r.nothingToPay).length;
  const slip = async (r: PayRow) => {
    const text = tr("Namaste {a}, your {b} salary: pay {c}, incentive {d}, advance cut {e}. Net {f}.", { a: r.name.split(" ")[0], b: monthName(month), c: formatPaise(r.payPaise), d: formatPaise(r.incentivePaise), e: formatPaise(r.advancePaise), f: formatPaise(r.netPaise) });
    window.open(waLink(r.phone, text), "_blank", "noopener");
  };
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Salary sheet, {a} {b}", { a: monthName(month), b: month.slice(0, 4) })} subtitle={tr("What each person is owed for the month, after advances. Mark paid when the money has gone.")}>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setMonth(prevMonth(month))} aria-label={tr("Previous month")}>‹</Button>
          <Button variant="ghost" onClick={() => setMonth(nextMonth(month))} disabled={month >= monthIST()} aria-label={tr("Next month")}>›</Button>
          {owner && <Link href="/app/incentives" className="text-sm font-semibold underline">{tr("Incentive rules")}</Link>}
        </div>
      </PageHeader>
      <TileGrid>
        <StatTile label={tr("Total net pay")} value={formatPaise(t.netPaise)} note={tr("{a} people, {b}", { a: s.rows.length, b: monthName(month) })} />
        <StatTile label={tr("Paid so far")} value={formatPaise(t.paidPaise)} note={tr("{a} of {b} paid", { a: t.paidCount, b: s.rows.length })} tone="in" />
        <StatTile label={tr("Still to pay")} value={formatPaise(t.duePaise)} note={tr("{a} still to pay", { a: toPay })} />
        <StatTile label={tr("Advances cut")} value={formatPaise(t.advancesCutPaise)} note={t.laterAdvancesPaise ? tr("More advances are in later months.") : tr("Taken off this month's salary.")} />
      </TileGrid>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-semibold">{tr("Pay for {a} working days (Sundays off)", { a: s.workingDays })}</span>
        <span className="text-muted">{tr("Paying by")}</span>
        <div role="group" aria-label={tr("Paying by")} className="flex gap-2">{MODES.map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={`h-9 rounded-full border px-3.5 text-sm font-semibold ${mode === k ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>{tr(l)}</button>)}</div>
      </div>
      {asked && (
        <section role="alertdialog" aria-labelledby="sure-h" aria-describedby="sure-d" onKeyDown={(e) => { if (e.key === "Escape" && !pay.isPending) setAsk(null); }} className="flex flex-col gap-3 rounded-2xl border border-line-strong bg-white p-5">
            <h2 id="sure-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Are you sure?")}</h2>
            <p id="sure-d" className="m-0 text-[15px]">{asked.netPaise <= 0 ? tr("Close {a} salary for {b}? The advance covers it, so there is nothing to pay.", { a: `${monthName(month)} ${month.slice(0, 4)}`, b: asked.name }) : tr("Mark {a} as paid to {b} by {c} for {d}?", { a: formatPaise(asked.netPaise), b: asked.name, c: by, d: `${monthName(month)} ${month.slice(0, 4)}` })}</p>
            <p className="m-0 text-sm text-ink-2">{asked.netPaise <= 0 ? (asked.carriedPaise ? tr("{a} of the advance is left. It is taken from the next salary. This cannot be undone.", { a: formatPaise(asked.carriedPaise) }) : tr("This cannot be undone.")) : mode === "cash" ? tr("It is added to Expenses and goes out of the cash drawer. It cannot be undone.") : tr("It is added to Expenses. It cannot be undone. KEPLIX does not send the money; pay it yourself first.")}</p>
            {pay.error && <ErrorNote error={pay.error} />}
            <div className="flex flex-wrap gap-2">
              <Button autoFocus disabled={pay.isPending} onClick={() => pay.mutate(asked.membershipId)}>{pay.isPending ? tr("Saving…") : asked.netPaise <= 0 ? tr("Yes, close it") : tr("Yes, mark paid")}</Button>
              <Button variant="ghost" disabled={pay.isPending} onClick={() => setAsk(null)}>{tr("Go back")}</Button>
            </div>
        </section>
      )}
      {owner && !locked && <StaffAdvance rows={s.rows} month={month} />}
      <DataTable<PayRow> label={tr("Salary sheet")} min={900} rows={s.rows} rowKey={(r) => r.membershipId} empty={tr("Nobody has a salary set yet. Add it on the staff page.")}
        cols={[
          { header: "Staff", w: "minmax(0,1.5fr)", cell: (r) => <span className="flex flex-col"><Link href={`/app/staff/${r.membershipId}`} className="kx-name font-semibold underline">{r.name}</Link><span className="text-[13px] text-muted">{r.role}{r.left && <b className="font-semibold text-bad">{" · "}{tr("Left the garage")}</b>}</span></span> },
          { header: "Type", w: "80px", cell: (r) => (r.type === "daily" ? tr("Daily") : tr("Monthly")) },
          { header: "Days", right: true, w: "60px", cell: (r) => r.days },
          { header: "Rate", right: true, w: "100px", cell: (r) => formatPaise(r.ratePaise) + (r.type === "daily" ? "/day" : "") },
          { header: "Pay", right: true, w: "100px", cell: (r) => formatPaise(r.payPaise) },
          { header: "Incentive", right: true, w: "90px", cell: (r) => (r.incentivePaise ? formatPaise(r.incentivePaise) : "-") },
          { header: "Advance", right: true, w: "90px", cell: (r) => <span className="flex flex-col items-end"><span>{r.advancePaise ? formatPaise(-r.advancePaise) : "-"}</span>{!!r.carriedPaise && <span className="text-[12px] text-muted">{tr("{a} still to cut", { a: formatPaise(r.carriedPaise) })}</span>}</span> },
          { header: "Net pay", right: true, w: "110px", cell: (r) => <b>{formatPaise(r.netPaise)}</b> },
          { header: "Status", w: "minmax(0,1.3fr)", cell: (r) => (
            <span className="flex flex-col items-start gap-1">
              {r.paid ? <span className="rounded-full bg-[#d8f3e1] px-2.5 py-0.5 text-[13px] font-semibold text-[#135c32]">{tr("Paid by {a}", { a: r.paid.mode.toUpperCase() })}</span>
                : r.nothingToPay ? <span className="text-[13px] text-muted">{tr("Nothing to pay")}</span>
                : !locked && <Button size="sm" disabled={pay.isPending} onClick={() => { pay.reset(); setAsk(r.membershipId); }}>{r.netPaise <= 0 ? tr("Close, advance covers it") : <>{tr("Mark paid by")} {by}</>}</Button>}
              <button type="button" className="text-[13px] font-semibold underline" onClick={() => slip(r)}>{tr("Share payslip")}</button>
            </span>) },
        ]} />
      <p className="text-[13px] text-muted">{tr("Pay = salary × days present ÷ {a} for monthly staff, or days × daily rate. Half days count as 0.5. Net pay = pay + incentive − advance deducted. Marking paid is written to the audit log and to Expenses (Salary) with the way it was paid. Cash also goes out of the Daily hisab.", { a: s.workingDays })}</p>
    </div>
  );
}
