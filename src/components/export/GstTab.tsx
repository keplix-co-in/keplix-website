"use client";
import type { ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import type { GstReport } from "@/lib/api";
import { taxOf, type CaPack } from "@/lib/caPack";
import { isRegular, monthName } from "@/lib/caPackBook";
import { Panel, Quiet } from "@/components/report/parts";
import { BTN, Table } from "./parts";

const Big = ({ k, v }: { k: ReactNode; v: string }) => <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line-strong pt-4"><span className="text-base font-[650]">{k}</span><span className="font-heading text-[34px] font-bold tracking-[-0.02em]">{v}</span></div>;

export function GstTab({ pack, gst, onCheck }: { pack: CaPack; gst: GstReport; onCheck: () => void }) {
  const tr = useT(); const regular = isRegular(pack); const c = pack.check; const month = monthName(pack.month);
  const billsNote = tr(gst.invoiceCount === 1 ? "On 1 bill" : "On {a} bills", { a: gst.invoiceCount }) + (gst.creditNoteCount ? `, ${tr(gst.creditNoteCount === 1 ? "after 1 credit note" : "after {a} credit notes", { a: gst.creditNoteCount })}` : "");
  const buys = pack.purchases.filter((p) => p.claim && p.taxPaise > 0).length; const exp = pack.expenses.filter((e) => taxOf(e) > 0).length; const back = gst.returnedGst ? taxOf(gst.returnedGst) : 0;
  const paidNote = [tr(buys === 1 ? "On 1 purchase bill" : "On {a} purchase bills", { a: buys }), exp > 0 && tr(exp === 1 ? "1 expense" : "{a} expenses", { a: exp }), back > 0 && tr("after {a} for goods sent back", { a: formatPaise(back) })].filter(Boolean).join(", ");
  const top = Math.max(gst.gstCollectedPaise, gst.inputCreditPaise, 1); const wide = (v: number) => `${Math.max(0, Math.round((v / top) * 1000) / 10)}%`;
  const bars = [{ k: tr("GST you collected"), v: gst.gstCollectedPaise, color: "#c2410c", note: billsNote }, { k: tr("GST you paid to suppliers"), v: gst.inputCreditPaise, color: "#1d4ed8", note: paidNote }];
  const left = gst.creditLeftPaise ?? 0; const blocked = gst.blockedCreditPaise ?? 0; const rent = gst.rentNoGstinPaise ?? 0;
  const differs = c?.look.filter((l) => l.kind === "differs") ?? []; const hsn = gst.hsn;
  const total = (f: (h: (typeof hsn)[number]) => number) => hsn.reduce((s, h) => s + f(h), 0);
  const line = (k: string, v: number) => <div key={k} className="flex items-baseline justify-between gap-4 text-[15px]"><span>{k}</span><b className="shrink-0 font-bold tabular-nums">{v < 0 ? `- ${formatPaise(-v)}` : formatPaise(v)}</b></div>;
  return <>
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr))]">
      <Panel title={tr("GST for {a}", { a: month })}>
        <div className="flex flex-col gap-[18px]">{bars.map((b) => <div key={b.k} className="flex flex-col gap-2"><div className="flex items-baseline justify-between gap-3 text-[15px]"><span className="font-medium">{b.k}</span><span className="font-[650] tabular-nums">{formatPaise(b.v)}</span></div><div aria-hidden className="h-2.5 overflow-hidden rounded bg-sunken"><div className="h-full rounded" style={{ width: wide(b.v), background: b.color }} /></div><span className="text-[13px] text-muted">{b.note}</span></div>)}</div>
        {regular && <Big k={tr("To pay, as per your books")} v={formatPaise(gst.toPayPaise)} />}
        {regular && left > 0 && <span className="text-sm text-muted">{tr("{a} credit left for next month", { a: formatPaise(left) })}</span>}
        {!regular && <Quiet>{tr("This garage is not on regular GST, so there is no GSTR-3B to file from here.")}</Quiet>}
      </Panel>
      {regular && <Panel title={tr("If your CA claims only what is on the portal")}>
        {!c ? <><Quiet>{tr("Give the GSTR-2B file to see this. KEPLIX then counts only the GST your suppliers have filed.")}</Quiet><button type="button" onClick={onCheck} className={`${BTN} w-fit`}>{tr("Check purchases")}</button></> : <>
          <div className="flex flex-col gap-3.5">
            {line(tr("GST you collected"), gst.gstCollectedPaise)}
            {line(tr(c.match.count === 1 ? "1 bill that matches" : "{a} bills that match", { a: c.match.count }), -taxOf(c.portalMatch))}
            {differs.length === 1 ? line(tr("{a}, portal amount", { a: differs[0]!.supplier }), -taxOf(c.portalDiffers)) : differs.length > 1 ? line(tr("{a} bills that differ, portal amount", { a: differs.length }), -taxOf(c.portalDiffers)) : null}
            {c.returnedPaise > 0 && line(tr("GST of goods sent back"), c.returnedPaise)}
            {(c.supplierNotesPaise ?? 0) > 0 && line(tr("Credit notes from suppliers"), c.supplierNotesPaise ?? 0)}
          </div>
          <Big k={tr("To pay")} v={formatPaise(c.toPayPaise)} />
          <span className="text-sm text-muted">{[c.creditLeftPaise > 0 && `${tr("{a} credit left for next month", { a: formatPaise(c.creditLeftPaise) })}.`, c.morePaise > 0 && tr("{a} more, until the open bills are sorted.", { a: formatPaise(c.morePaise) }), (c.noItcPaise ?? 0) > 0 && tr("{a} GST is left out because the portal marks it as not claimable.", { a: formatPaise(c.noItcPaise ?? 0) }), tr("Your CA decides the final amount.")].filter(Boolean).join(" ")}</span>
        </>}
      </Panel>}
    </div>
    {regular && <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm leading-normal text-ink-2">
      <li>{tr("Match with GSTR-2B before you file. Credit from before this month is not counted here; the GST portal has the right balance.")}</li>
      {blocked > 0 && <li>{tr("{a} GST on food and drinks is left out. It usually cannot be claimed.", { a: formatPaise(blocked) })}</li>}
      {rent > 0 && <li>{tr("{a} rent was paid without a GST number. If the landlord is not registered, you may have to pay 18% GST on it yourself (reverse charge). It is not in this total; ask your CA.", { a: formatPaise(rent) })}</li>}
    </ul>}
    <Panel title={tr("Sales by HSN code")}>
      {hsn.length === 0 ? <Quiet>{tr("No sales in {a}.", { a: month })}</Quiet> : <Table label={tr("Sales by HSN code")} minW={640} cols={[{ label: tr("HSN"), w: 14 }, { label: tr("What"), w: 36 }, { label: tr("Rate"), w: 12, num: true }, { label: tr("Before GST"), w: 20, num: true }, { label: tr("GST"), w: 18, num: true }]}
        rows={hsn.map((h) => ({ key: `${h.code}-${h.rate}`, cells: [h.code, h.what, `${h.rate}%`, formatPaise(h.taxablePaise), formatPaise(h.taxPaise)] }))} foot={[tr("Total"), "", "", formatPaise(total((h) => h.taxablePaise)), formatPaise(total((h) => h.taxPaise))]} />}
    </Panel>
    <Panel title={tr("GST split")}>
      <Table label={tr("GST split")} minW={560} cols={[{ label: "", w: 40 }, { label: "CGST", w: 20, num: true }, { label: "SGST", w: 20, num: true }, { label: "IGST", w: 20, num: true }]} rows={[
        { key: "c", cells: [tr("Collected"), formatPaise(gst.cgstPaise), formatPaise(gst.sgstPaise), formatPaise(gst.igstPaise ?? 0)] }, { key: "p", cells: [tr("Paid to suppliers"), formatPaise(gst.inputCgstPaise), formatPaise(gst.inputSgstPaise), formatPaise(gst.inputIgstPaise ?? 0)] }]} />
    </Panel>
  </>;
}
