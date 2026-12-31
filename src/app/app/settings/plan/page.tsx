"use client";
import { useT } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { team2, type PlanOrder } from "@/lib/team2";
import { useMe } from "@/hooks/useMe";
import { formatPaise } from "@/lib/money";
import { fmtDate } from "@/lib/dates";
import { MODULE_LABEL, PLAN_NAMES } from "@/lib/plans";
import { PlanPayBox, PlanPayments } from "@/components/PlanPay";
import { Button, Crumb, ErrorNote, ErrorState, Loading, NoAccess, PageHeader } from "@/components/ui";
import { FOOT, H2, SEC, SUB } from "@/components/settingsKit";

/** Plan and billing: current plan, trial, usage, plan list, paying by UPI and past payments. Owner only. Paying opens once the KEPLIX UPI ID is set on the server. */
export default function PlanBilling() {
  const tr = useT();
  const me = useMe(); const owner = me.data?.role.key === "owner";
  const q = useQuery({ queryKey: ["plan"], queryFn: team2.plan, enabled: owner });
  const qc = useQueryClient();
  const [order, setOrder] = useState<PlanOrder | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const start = useMutation({ mutationFn: team2.planOrder, onSuccess: setOrder });
  // after the box is drawn: it opens far below the button on a phone
  useEffect(() => { if (order) box.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }); }, [order]);
  // the access may change with a sent payment, so the whole app re-reads /me too
  const paid = () => { setOrder(null); void qc.invalidateQueries({ queryKey: ["plan"] }); void qc.invalidateQueries({ queryKey: ["me"] }); };
  if (me.isLoading) return <Loading />;
  if (!owner) return <NoAccess need={tr("View plan and billing")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what={tr("plan and billing")} error={q.error} onRetry={() => q.refetch()} />;
  const p = q.data; const u = p.usage;
  const payments = p.payments ?? []; const waiting = payments.find((x) => x.status === "pending_check");
  const running = p.plan !== "free"; const noEnd = running && !p.planEndsAt;
  const ready = !!p.pay?.ready && !waiting && !noEnd;
  /** A renewal: the plan already paid for lasts longer than the 48 hours of checking, so the earlier date must not be shown. */
  const keepsRunning = running && !!p.planEndsAt && waiting?.plan === p.plan && (!p.checking || new Date(p.planEndsAt) > new Date(p.checking.until));
  /** Text on the plan's button, or null when it cannot be bought now (a smaller plan waits until the current one ends). */
  const payLabel = (key: string) => (!ready || (p.plan === "business" && key === "starter") ? null : key === p.plan ? tr("Pay for the next month") : running ? tr("Move to this plan") : tr("Choose this plan"));
  const state = p.ended ? tr("Your free trial or plan has ended. Saved records stay open. Choose a plan to add new work.")
    : p.onTrial ? running && p.planEndsAt ? tr("{a} days left in your trial. {b} is paid until {c}.", { a: p.trialDaysLeft, b: tr(PLAN_NAMES[p.plan] ?? p.plan), c: fmtDate(p.planEndsAt) }) : tr("{a} days left. No payment is taken unless you choose a plan.", { a: p.trialDaysLeft })
    : p.planEndsAt ? tr("Your plan is active until {a}.", { a: fmtDate(p.planEndsAt) })
    : running ? tr("Your plan is active.") : tr("Open while we check your payment.");
  const bar = (used: number, inc: number | null) => <span className="h-2 w-full overflow-hidden rounded-full bg-chip"><span className="block h-full bg-ink" style={{ width: `${inc ? Math.min(100, Math.round((used / inc) * 100)) : used ? 8 : 0}%` }} /></span>;
  return (
    <div className="flex flex-col gap-6">
      <Crumb href="/app/settings" label={tr("Settings")} />
      <PageHeader title={tr("Plan and billing")} subtitle={tr("Your KEPLIX plan, what you have used, and how to pay.")} />
      <section className={SEC}><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-col"><span className="font-heading text-[26px] font-bold">{tr(!running && !p.onTrial && p.checking ? PLAN_NAMES[p.checking.plan] ?? p.planName : p.planName)}</span><span className="text-sm text-ink-2">{state}</span></div>{p.onTrial && <span className="rounded-full bg-[#fdf0c8] px-3 py-1 text-sm font-semibold text-[#7a4b05]">{tr("Trial")}</span>}</div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold">{tr("Logins")}</span><b>{u.loginsIncluded === null ? tr("{a}, unlimited", { a: u.logins }) : tr("{a} of {b}", { a: u.logins, b: u.loginsIncluded })}</b>{bar(u.logins, u.loginsIncluded)}</div>
          <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold">{tr("Job cards this month")}</span><b>{p.ended ? u.jobsThisMonth : tr("{a}, unlimited", { a: u.jobsThisMonth })}</b>{bar(u.jobsThisMonth, null)}</div></div>
        {p.onTrial && <span className={FOOT}>{tr("The 30-day trial includes everything in Workshop Pro.")}</span>}</section>
      {waiting && <section className={SEC} role="status"><h2 className={H2}>{tr("We are checking your payment")}</h2><span className="text-sm">{tr("UTR {a}", { a: waiting.utr })} · {formatPaise(waiting.amountPaise, { decimals: true })}. {keepsRunning ? tr("Your plan is active until {a}.", { a: fmtDate(p.planEndsAt) }) : p.checking ? tr("You can use {a} until {b} while we check.", { a: tr(PLAN_NAMES[p.checking.plan] ?? ""), b: fmtDate(p.checking.until) }) : tr("Your plan starts when we find the payment in our bank.")}</span></section>}
      <section className={SEC}><h2 className={H2}>{tr("Plans")}</h2><p className={SUB}>{tr("GST extra on all plans.")}</p>
        <div className="grid gap-4 md:grid-cols-3">{p.plans.filter((x) => x.key !== "free").map((x) => <div key={x.key} className={`flex flex-col gap-1 rounded-xl border p-4 ${x.key === p.plan && !p.onTrial ? "border-ink" : "border-line"}`}><b className="text-[17px]">{tr(x.name)}</b><span className="text-[13px] text-ink-2">{tr(x.tag)}</span><span className="font-heading text-[24px] font-bold">{tr("{a}/mo", { a: formatPaise(x.pricePaise) })}</span><ul className="m-0 flex list-disc flex-col gap-0.5 pl-4 text-[13px]">{(x.modules ?? []).map((m) => <li key={m}>{tr(MODULE_LABEL[m])}</li>)}<li>{tr("Unlimited job cards")}</li><li>{x.logins === null ? tr("Unlimited staff logins") : tr("{a} staff logins", { a: x.logins })}</li></ul>{x.key === p.plan && !p.onTrial && <span className="text-[13px] font-semibold">{tr("Your plan")}</span>}{payLabel(x.key) && <Button className="mt-auto" variant={x.key === "business" || x.key === p.plan ? "primary" : "ghost"} disabled={start.isPending} onClick={() => start.mutate(x.key)}>{payLabel(x.key)}</Button>}</div>)}
          <div className="flex flex-col gap-1 rounded-xl border border-dashed border-line p-4"><b className="text-[17px]">{tr("Dealership")}</b><span className="text-[13px] text-ink-2">{tr("For vehicle dealers. We are still building it.")}</span><span className="font-heading text-[24px] font-bold">{tr("Coming soon")}</span></div></div>
        <ErrorNote error={start.error} />
        {ready && p.plan === "business" && <span className={FOOT}>{tr("You can move to a smaller plan when your current plan ends")}.</span>}
        {ready && p.plan === "starter" && <span className={FOOT}>{tr("If you move up, the days you have left are counted towards the new plan.")}</span>}
        {p.pay && !p.pay.ready && <p role="note" className="m-0 rounded-xl bg-[#fdf0c8] px-4 py-3 text-[15px] text-[#7a4b05]">{tr("To take a plan, write to us and we will start it for you.")} <a href="mailto:support@keplix.co.in" className="font-semibold underline">support@keplix.co.in</a></p>}</section>
      <div ref={box} className="scroll-mt-20 empty:hidden">{order && <PlanPayBox key={order.id} order={order} onDone={paid} onClose={() => setOrder(null)} />}</div>
      <PlanPayments rows={payments} />
    </div>
  );
}
