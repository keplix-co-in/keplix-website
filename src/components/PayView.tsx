"use client";
import { useT, usePrintInEnglish } from "@/lib/i18n";
import { LangButton } from "@/components/customer/LinkFrame";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import qrcode from "qrcode-generator";
import { api, type PublicBill } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { billNo } from "@/lib/moneyUi";
import { fmtTime } from "@/lib/dates";
import { Icon, ICON, Plate } from "@/components/marketing/shared";

/** C-Paid: what the customer sees after "I have paid". Waiting until the garage confirms in its bank; never marks paid by itself. */
function PayDone({ d, confirmed, onFix }: { d: PublicBill; confirmed: boolean; onFix: () => void }) {
  const tr = useT();
  const p = confirmed ? d.lastPayment : d.pendingPayment;
  const amount = formatPaise(confirmed ? d.bill.paidPaise : d.pendingPayment?.amountPaise ?? d.bill.balancePaise);
  const at = p?.at ? new Date(p.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "";
  return (
    <section role="status" className={`${card} gap-3`} aria-label={tr("Payment")}>
      <div className="flex items-center gap-3"><span className={`grid size-11 flex-none place-items-center rounded-full ${confirmed ? "bg-[#d8f3e1] text-ok" : "bg-[#fdf0c8] text-[#7a4b05]"}`} aria-hidden><Icon d={confirmed ? "M5 12l5 5 9-10" : "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2"} stroke={2} /></span>
        <div className="flex flex-col"><h2 className="m-0 text-lg font-bold">{confirmed ? tr("Payment confirmed") : tr("Waiting for the garage to confirm")}</h2>
          <span className="text-sm text-ink-2">{confirmed ? tr("{a} received your {b}. This is your receipt.", { a: d.garage.name, b: amount }) : tr("We sent your UTR to {a}. They will match it with their bank.", { a: d.garage.name })}</span></div></div>
      <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm"><dt className="text-ink-2">{tr("Amount")}</dt><dd className="m-0 text-right font-semibold tabular-nums">{amount}</dd>
        {p?.utrLast4 && <><dt className="text-ink-2">UTR</dt><dd className="m-0 text-right font-mono">{tr("ending {a}", { a: p.utrLast4 })}</dd></>}
        {at && <><dt className="text-ink-2">{confirmed ? tr("Confirmed") : tr("Sent")}</dt><dd className="m-0 text-right">{at}</dd></>}
        <dt className="text-ink-2">{tr("Bill")}</dt><dd className="m-0 text-right font-mono">{billNo(d.bill.number, d.bill.issuedAt, d.bill.invoiceNo)}</dd>
        <dt className="text-ink-2">{tr("Status")}</dt><dd className="m-0 text-right"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${confirmed ? "bg-[#d8f3e1] text-ok" : "bg-[#fdf0c8] text-[#7a4b05]"}`}>{confirmed ? tr("Paid") : tr("Waiting")}</span></dd></dl>
      {!confirmed && <><div className="flex flex-col gap-1 border-t border-[#f0ece4] pt-3 text-sm text-ink-2"><span className="font-semibold text-ink">{tr("What happens next")}</span><span>{tr("1. The garage checks its bank for {a} with this UTR.", { a: amount })}</span><span>{tr("2. They tap confirm. You get a WhatsApp message.")}</span><span>{tr("3. This page turns to Paid. Nothing more for you to do.")}</span></div>
        <button type="button" onClick={onFix} className="cursor-pointer border-0 bg-transparent p-0 text-left text-sm font-semibold text-ink underline">{tr("I typed the wrong UTR. Fix it")}</button></>}
      {confirmed && <span className="text-sm text-ink-2">{tr("Your car can be collected once the garage says it is ready.")}</span>}
    </section>
  );
}

export function validUtr(v: string) { return /^\d{12}$/.test(v); }

const card = "flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4";
const outlineBtn = "inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline";

export function UpiQr({ uri, label = "UPI QR code for this bill", className = "size-[108px]" }: { uri: string; label?: string; className?: string }) {
  const svg = useMemo(() => { const q = qrcode(0, "M"); q.addData(uri); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }, [uri]);
  return <div role="img" aria-label={label} className={`${className} flex-none rounded-lg border border-line bg-white p-1.5 [&>svg]:size-full`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

/** C-Bill.dc.html (390px customer bill): garage bar, invoice card, pay card (button + QR + UTR), PDF + call. */
export function PayView({ billId, sig }: { billId: string; sig: string }) {
  const tr = useT(); usePrintInEnglish();
  const q = useQuery({ queryKey: ["pay", billId, sig], queryFn: () => api.publicBill(billId, sig), retry: false });
  const [utr, setUtr] = useState(""); const [sent, setSent] = useState(false);
  const [fix, setFix] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [hi, setHi] = useState(false);
  const t = (en: string, hindi: string) => (hi ? hindi : en);

  if (q.isLoading) return <p className="p-4 text-sm text-muted" aria-live="polite">{tr("Loading your bill…")}</p>;
  if (q.error || !q.data) return <p role="alert" className="m-4 rounded-lg bg-[#fde4e1] p-3 text-sm font-semibold text-bad">{q.error instanceof Error ? tr(q.error.message) : tr("Bill not found")}</p>;
  const d = q.data; const b = d.bill; const due = b.balancePaise;
  const paid = due <= 0 && b.status !== "cancelled";
  const hasTax = (b.cgstPaise ?? 0) > 0 || (b.sgstPaise ?? 0) > 0;
  const date = new Date(b.issuedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const car = [d.vehicle?.make, d.vehicle?.model].filter(Boolean).join(" ");

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!validUtr(utr)) return setErr(tr("UTR is 12 digits"));
    setBusy(true);
    try { await api.submitUtr(billId, sig, utr); setSent(true); setFix(false); await q.refetch(); } catch (x) { setErr(x instanceof Error ? tr(x.message) : tr("Could not send. Try again.")); } finally { setBusy(false); }
  }
  // The whole amount is already reported as paid and waiting for the garage: asking for it again could make the customer pay twice.
  const reported = !paid && (sent || (d.pendingPayment?.amountPaise ?? 0) >= due);
  const showForm = !sent && (!d.pendingPayment || fix);
  const payAmount = formatPaise(d.upiAmountPaise ?? due);
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col bg-paper text-ink">
      <header className="flex items-center gap-3 bg-night px-5 py-4 text-night-text">
        <span className="grid size-[38px] flex-none place-items-center rounded-[10px] bg-accent font-heading text-lg font-bold text-white" aria-hidden>{d.garage.name.charAt(0).toUpperCase()}</span>
        <div className="flex min-w-0 flex-1 flex-col"><h1 className="m-0 truncate font-heading text-lg font-bold">{d.garage.name}</h1>{d.garage.city && <span className="text-[13px] text-night-muted">{d.garage.city}</span>}</div>
        <LangButton />
      </header>
      <main className="flex flex-1 flex-col gap-3.5 p-4">
        {paid && <PayDone d={d} confirmed onFix={() => {}} />}
        {b.status === "cancelled" && <div role="status" className="rounded-[14px] bg-[#fde4e1] px-4 py-3.5 font-bold text-bad">{tr("This bill was cancelled by the garage.")}</div>}
        {!paid && (sent || !!d.pendingPayment) && !fix && b.status !== "cancelled" && <PayDone d={d} confirmed={false} onFix={() => { setFix(true); setSent(false); }} />}
        <section className={card} aria-label={tr("Bill")}>
          <div className="flex items-baseline justify-between gap-2"><span className="text-base font-bold">{b.taxInvoice !== false ? tr("Tax invoice") : b.gstType === "unregistered" ? tr("Bill") : tr("Bill of supply")} <span className="font-mono text-sm">{billNo(b.number, b.issuedAt, b.invoiceNo)}</span></span><span className="text-[13px] text-ink-2">{date}</span></div>
          <div className="flex flex-wrap items-center gap-2.5">
            {d.vehicle && <Plate plate={d.vehicle.plate} size="lg" />}
            <span className="text-sm text-ink-2">{[d.customerName, car].filter(Boolean).join(" · ")}</span>
          </div>
          <ul className="m-0 flex list-none flex-col border-t border-[#f0ece4] p-0">
            {b.lines.map((l, i) => (
              <li key={l.id ?? i} className="flex justify-between gap-2.5 border-b border-[#f0ece4] py-2.5 text-[15px]">
                <span className="flex flex-col"><span className="font-semibold">{l.name}{l.qty !== 1 ? ` × ${l.qty}` : ""}</span><span className="text-[13px] text-muted">{l.kind === "part" ? tr("Part") : tr("Labour")}{l.hsn ? ` · ${l.kind === "part" ? "HSN" : "SAC"} ${l.hsn}` : ""}{l.gstRate ? ` · GST ${l.gstRate}%` : ""}</span></span>
                <span className="whitespace-nowrap tabular-nums">{formatPaise(l.totalPaise, { decimals: true })}</span>
              </li>
            ))}
          </ul>
          <dl className="m-0 flex flex-col gap-[3px] text-sm text-ink-2">
            <div className="flex justify-between"><dt>{tr("Taxable value")}</dt><dd className="m-0 tabular-nums">{formatPaise(b.subtotalPaise, { decimals: true })}</dd></div>
            {b.interstate && b.taxPaise > 0 ? <div className="flex justify-between"><dt>IGST</dt><dd className="m-0 tabular-nums">{formatPaise(b.taxPaise, { decimals: true })}</dd></div> : hasTax ? <>
              <div className="flex justify-between"><dt>CGST</dt><dd className="m-0 tabular-nums">{formatPaise(b.cgstPaise, { decimals: true })}</dd></div>
              <div className="flex justify-between"><dt>SGST</dt><dd className="m-0 tabular-nums">{formatPaise(b.sgstPaise, { decimals: true })}</dd></div>
            </> : b.taxPaise > 0 && <div className="flex justify-between"><dt>{tr("Tax")}</dt><dd className="m-0 tabular-nums">{formatPaise(b.taxPaise, { decimals: true })}</dd></div>}
          </dl>
          <div className="flex items-baseline justify-between font-heading text-2xl font-bold tracking-[-0.025em]"><span>{tr("Total")}</span><span className="tabular-nums">{formatPaise(b.totalPaise)}</span></div>
          {(d.declined ?? []).length > 0 && <span className="text-[13px] text-muted">{tr("You said no to {a}. Not charged.", { a: d.declined!.join(", ") })}</span>}
          {b.paidPaise > 0 && !paid && <div className="flex justify-between text-sm text-ink-2"><span>{tr("Paid so far")}</span><span className="tabular-nums">{formatPaise(b.paidPaise)}</span></div>}
        </section>
        {!paid && b.status !== "cancelled" && (!reported || showForm) && (
          <section className={`${card} gap-3.5`} aria-label={tr("Pay")}>
            {reported ? null : d.upiUri ? <>
              <a href={d.upiUri} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent px-[18px] text-base font-semibold text-white no-underline hover:bg-accent-dark">{tr("Pay {a} with any UPI app", { a: payAmount })}</a>
              <div className="flex items-center gap-3.5">
                <UpiQr uri={d.upiUri} />
                <div className="flex flex-col gap-1 text-sm text-ink-2"><span className="font-semibold text-ink">{tr("Or scan from another phone")}</span><span>{tr("No fee. Money goes straight to the garage.")}</span></div>
              </div>
            </> : <p className="m-0 rounded-lg bg-[#fdf0c8] p-3 text-sm text-[#7a4b05]">{tr("Online UPI payment is not set up for this garage yet. Please pay at the counter, or pay the garage by UPI directly and enter the UTR below.")}</p>}
            {showForm && (
              <form onSubmit={submit} className={`flex flex-col gap-1.5 ${reported ? "" : "border-t border-[#f0ece4] pt-3"}`}>
                <label htmlFor="utr" className="text-sm font-semibold text-ink-2">{tr("Already paid? Enter the 12-digit UTR")}</label>
                <div className="flex gap-2">
                  <input id="utr" inputMode="numeric" maxLength={12} placeholder="e.g. 412345670281" value={utr} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} aria-invalid={err ? true : undefined}
                    className="box-border h-12 min-w-0 flex-1 rounded-[10px] border border-line-strong bg-white px-3 font-mono" />
                  <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-ink px-[18px] font-semibold text-paper disabled:opacity-60">{tr("Send")}</button>
                </div>
                {err && <span role="alert" className="text-[13px] font-semibold text-bad">{err}</span>}
                <details className="text-[13px] text-ink-2"><summary className="cursor-pointer font-semibold">{tr("What happens after I send it?")}</summary><p className="m-0 mt-1">{tr("The garage checks the UTR in their bank app and confirms. This page then shows Paid.")}</p></details>
              </form>
            )}
          </section>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} className={outlineBtn}><Icon d="M12 3v12M7 10l5 5 5-5M4 21h16" stroke={1.8} />{tr("Download PDF")}</button>
          {d.garage.phone && <a href={`tel:${d.garage.phone}`} className={outlineBtn}><Icon d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" stroke={1.8} />{tr("Call garage")}</a>}
        </div>
      </main>
      <footer className="flex flex-col items-center gap-1 py-3.5 text-center text-xs text-muted"><a href="/customer-privacy" className="underline">{tr("How the garage uses your details")}</a><span>{tr("Made with KEPLIX")}</span></footer>
    </div>
  );
}
