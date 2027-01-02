"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tk, useT } from "@/lib/i18n";
import { fmtDate } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { PLAN_NAMES } from "@/lib/plans";
import { team2, type PlanOrder, type PlanPaymentRow } from "@/lib/team2";
import { Button, ErrorNote, Field, Input, Textarea } from "@/components/ui";
import { UpiQr, validUtr } from "@/components/PayView";
import { FOOT, H2, SEC, SUB } from "@/components/settingsKit";

const rs = (paise: number) => formatPaise(paise, { decimals: true });

/** One opened plan payment: amount, UPI button and QR, then the UTR. The server works out every amount. */
export function PlanPayBox({ order, onDone, onClose }: { order: PlanOrder; onDone: () => void; onClose: () => void }) {
  const tr = useT();
  const [utr, setUtr] = useState("");
  const send = useMutation({ mutationFn: () => team2.planUtr(order.id, utr), onSuccess: onDone });
  const rows: [string, string][] = [[tr(PLAN_NAMES[order.plan] ?? order.plan), rs(order.basePaise)], [tr("GST 18%"), rs(order.gstPaise)]];
  return (
    <section className={SEC} aria-label={tr("Pay by UPI")}>
      <div className="flex items-start justify-between gap-3"><h2 className={H2}>{tr("Pay by UPI")}</h2><Button variant="ghost" size="sm" onClick={onClose}>{tr("Close")}</Button></div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <dl className="m-0 flex flex-col gap-1.5 text-[15px]">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-ink-2">{k}</dt><dd className="m-0">{v}</dd></div>)}
            <div className="flex justify-between gap-3 border-t border-line pt-1.5 font-bold"><dt>{tr("To pay for one month")}</dt><dd className="m-0">{rs(order.amountPaise)}</dd></div>
          </dl>
          <a href={order.upiLink} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-4 text-[15px] font-semibold text-white no-underline md:hidden">{tr("Pay {a} with any UPI app", { a: rs(order.amountPaise) })}</a>
          <div className="flex items-center gap-4">
            <UpiQr uri={order.upiLink} label={tr("UPI QR code for your plan")} className="size-[148px]" />
            <div className="flex min-w-0 flex-col gap-1 text-[13px] text-ink-2"><span>{tr("Scan with any UPI app")}</span><b className="break-all text-[15px] text-ink">{order.upiId}</b><span>{order.payeeName}</span><span>{tr("Note: {a}", { a: order.ref })}</span></div>
          </div>
        </div>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (validUtr(utr) && !send.isPending) send.mutate(); }}>
          <Field label={tr("UTR (12 digits)")} hint={tr("After you pay, open the payment in your UPI app. The UTR is the 12-digit number there.")}>
            <Input name="utr" value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, "").slice(0, 12))} inputMode="numeric" maxLength={12} autoComplete="off" />
          </Field>
          <Button type="submit" disabled={!validUtr(utr) || send.isPending}>{send.isPending ? tr("Sending…") : tr("I have paid")}</Button>
          <ErrorNote error={send.error} />
          <span className={FOOT}>{tr("We check the UTR against our bank account. No money is taken again by itself next month.")}</span>
        </form>
      </div>
    </section>
  );
}

/** The number that finds the payment: the UTR for UPI, Razorpay's own for an online payment. */
export const payRef = (tr: ReturnType<typeof useT>, p: PlanPaymentRow) => (p.method === "online" ? tr("Razorpay {a}", { a: p.paymentId ?? "" }) : tr("UTR {a}", { a: p.utr ?? "" }));

const STATUS: Record<PlanPaymentRow["status"], { label: string; cls: string }> = {
  pending_check: { label: tk("Being checked"), cls: "bg-[#fdf0c8] text-[#7a4b05]" },
  paid: { label: tk("Payment received"), cls: "bg-[#d8f3e1] text-ok" },
  rejected: { label: tk("Not found"), cls: "bg-[#fde4e1] text-bad" },
};

function PaymentRow({ p }: { p: PlanPaymentRow }) {
  const tr = useT(); const qc = useQueryClient();
  const [open, setOpen] = useState(false); const [reason, setReason] = useState("");
  const ask = useMutation({ mutationFn: () => team2.planRefund(p.id, reason.trim()), onSuccess: () => { setOpen(false); void qc.invalidateQueries({ queryKey: ["plan"] }); } });
  // for an online payment the money did reach us, so "Not found" would be wrong
  const s = p.status === "rejected" && p.method === "online" ? { ...STATUS.rejected, label: tk("Not accepted") } : STATUS[p.status];
  return (
    <li className="flex flex-col gap-2 border-t border-line-soft py-3 first:border-t-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><b>{tr(PLAN_NAMES[p.plan] ?? p.plan)}</b><span className={`rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${s.cls}`}>{tr(s.label)}</span></div>
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-[13px] text-ink-2"><span>{fmtDate(p.submittedAt)} · {payRef(tr, p)} · {p.ref}</span><span>{tr("{a} with {b} GST", { a: rs(p.amountPaise), b: rs(p.gstPaise) })}</span></div>
      {p.status === "paid" && p.periodFrom && p.periodTo && <span className="text-[13px]">{tr("For {a} to {b}", { a: fmtDate(p.periodFrom), b: fmtDate(p.periodTo) })}</span>}
      {p.status === "rejected" && <span className="text-[13px] text-bad">{p.rejectReason}</span>}
      {p.refundStatus === "asked" && <span className="text-[13px]">{tr("You asked for a refund. We will answer here.")}</span>}
      {p.refundStatus === "done" && <span className="text-[13px]">{tr("{a} sent back on {b}. Reference {c}.", { a: rs(p.refundPaise ?? 0), b: fmtDate(p.refundedAt), c: p.refundRef ?? "" })}</span>}
      {p.refundStatus === "declined" && <span className="text-[13px]">{tr("Refund not given.")} {p.refundAnswer}</span>}
      {p.canAskRefund && !open && <div><Button variant="ghost" size="sm" onClick={() => setOpen(true)}>{tr("Ask for a refund")}</Button></div>}
      {p.canAskRefund && open && (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (reason.trim().length >= 3 && !ask.isPending) ask.mutate(); }}>
          <Field label={tr("Why do you want a refund?")}><Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={2} /></Field>
          <div className="flex gap-2"><Button type="submit" size="sm" disabled={reason.trim().length < 3 || ask.isPending}>{ask.isPending ? tr("Sending…") : tr("Ask for a refund")}</Button><Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>{tr("Close")}</Button></div>
          <ErrorNote error={ask.error} />
        </form>
      )}
    </li>
  );
}

/** What the garage has paid KEPLIX. These are payment records, not tax invoices. */
export function PlanPayments({ rows }: { rows: PlanPaymentRow[] }) {
  const tr = useT();
  return (
    <section className={SEC}><h2 className={H2}>{tr("Your payments to KEPLIX")}</h2><p className={SUB}>{tr("You can ask for a full refund within 7 days of a payment being confirmed.")}</p>
      {rows.length ? <ul className="m-0 flex list-none flex-col p-0">{rows.map((p) => <PaymentRow key={p.id} p={p} />)}</ul> : <span className="text-sm">{tr("No payments yet.")}</span>}
    </section>
  );
}
