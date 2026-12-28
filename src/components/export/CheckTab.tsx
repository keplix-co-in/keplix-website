"use client";
import { useRef, type ReactNode } from "react";
import { useT, tk } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import { fmtTime, todayIST } from "@/lib/dates";
import { waLink } from "@/lib/wa";
import type { CaPack, Check2b, Look } from "@/lib/caPack";
import { isRegular, monthLong, monthName } from "@/lib/caPackBook";
import { Panel, Quiet } from "@/components/report/parts";
import { BTN, LinkBtn, Pill, Table, type Tone } from "./parts";
import { dayMonth } from "./StatusStrip";

const KIND: Record<Look["kind"], { label: string; tone: Tone }> = { differs: { label: tk("Amount differs"), tone: "amber" }, notFiled: { label: tk("Not filed"), tone: "red" }, notEntered: { label: tk("Not entered"), tone: "blue" } };
const WHY: Record<Look["why"], string> = {
  swapped: tk("The two amounts look swapped. Check the paper bill."), taxKind: tk("One side has CGST and SGST, the other has IGST. Check the paper bill."), amount: tk("The GST is not the same in both places. Check the paper bill."),
  notFiled: tk("Ask them to file, or your CA cannot claim this GST."), notEntered: tk("The supplier filed this bill, but it is not in KEPLIX."),
};
/** GST of each part of the bar, as entered in KEPLIX. The three add up to the GST paid to suppliers. */
export const barParts = (c: Check2b) => {
  const differs = c.look.filter((l) => l.kind === "differs").reduce((s, l) => s + (l.ownPaise ?? 0), 0);
  return { match: c.match.paise, differs, notFiled: c.notFiled.paise, total: c.match.paise + differs + c.notFiled.paise, bills: c.match.count + c.differs.count + c.notFiled.count };
};

export function CheckTab({ pack, busy, problem, onFile }: { pack: CaPack; busy: boolean; problem: string | null; onFile: (f: File) => void }) {
  const tr = useT(); const input = useRef<HTMLInputElement>(null); const c = pack.check; const month = monthName(pack.month);
  if (!isRegular(pack)) return <Panel title={tr("Check your purchases against the GST portal")}><Quiet>{tr("This is only for garages on regular GST, because only they can claim the GST on purchases.")}</Quiet></Panel>;
  const time = (iso: string) => { const day = new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10); return day === todayIST() ? tr("Checked today at {a} by {b}. The file itself was not kept.", { a: fmtTime(iso), b: c?.by }) : tr("Checked on {a} by {b}. The file itself was not kept.", { a: dayMonth(iso), b: c?.by }); };
  const parts = c ? barParts(c) : null;
  const act = (l: Look): ReactNode => {
    if (l.kind === "notFiled") {
      const wa = waLink(l.phone, tr("Hello, your bill {a} of {b} with GST {c} is not on the GST portal yet. Please file it in your GSTR-1.", { a: l.billNo, b: dayMonth(l.date), c: formatPaise(l.ownPaise ?? 0) }));
      return wa ? <LinkBtn href={wa} className="w-[176px]">{tr("Message supplier")}</LinkBtn> : <LinkBtn href="/app/suppliers" className="w-[176px]">{tr("Open suppliers")}</LinkBtn>;
    }
    const to = l.expenseId ? "/app/cash" : l.supplierId ? `/app/purchases?supplierId=${l.supplierId}` : "/app/purchases";
    return <LinkBtn href={to} className="w-[176px]">{l.kind === "differs" ? tr("Correct the bill") : tr("Add this bill")}</LinkBtn>;
  };
  const tiles: { label: string; tone: Tone; n: number; note: string }[] = c ? [
    { label: tr("Match"), tone: "green", n: c.match.count, note: tr("Nothing to do") }, { label: tr("Amount differs"), tone: "amber", n: c.differs.count, note: c.differs.count ? tr("{a} apart", { a: formatPaise(c.differs.paise) }) : tr("None") },
    { label: tr("Not filed"), tone: "red", n: c.notFiled.count, note: c.notFiled.count ? tr("{a} waiting", { a: formatPaise(c.notFiled.paise) }) : tr("None") }, { label: tr("Not entered"), tone: "blue", n: c.notEntered.count, note: c.notEntered.count ? tr("{a} you may be missing", { a: formatPaise(c.notEntered.paise) }) : tr("None") },
  ] : [];
  const segs = parts ? [{ label: tr("Matches"), color: "#15803d", paise: parts.match }, { label: tr("Amount differs"), color: "#e8b04a", paise: parts.differs }, { label: tr("Supplier has not filed"), color: "#d9503f", paise: parts.notFiled }].filter((s) => s.paise > 0) : [];
  return <>
    <Panel title={tr("Check your purchases against the GST portal")} note={tr("Download GSTR-2B from the GST portal and give it here. KEPLIX compares every bill.")}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#8a8072] bg-paper px-4 py-3.5">
        <span className="flex min-w-0 flex-[1_1_260px] flex-col gap-0.5"><b className="text-[15px] font-[650]">GSTR-2B, {monthLong(pack.month)}</b><span className="text-sm text-muted">{c ? time(c.at) : tr("Choose the JSON file. It is read on this device and only the list of bills is sent. The portal has it from the 14th of the next month.")}</span></span>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={BTN}>{busy ? tr("Checking…") : c ? tr("Use another file") : tr("Choose file")}</button>
        <input ref={input} type="file" accept=".json,application/json" aria-label={tr("GSTR-2B file")} className="sr-only" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onFile(f); }} />
      </div>
      {problem && <p role="alert" className="m-0 text-sm font-semibold text-bad">{problem}</p>}
      {c && parts && <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3 text-[15px]"><span className="font-[650]">{tr("GST you paid to suppliers")}</span><b className="font-[650] tabular-nums">{tr(parts.bills === 1 ? "{a} on 1 bill" : "{a} on {b} bills", { a: formatPaise(parts.total), b: parts.bills })}</b></div>
        {segs.length > 0 && <>
          <div aria-hidden className="flex h-[26px] gap-0.5">{segs.map((s, i) => <span key={s.label} title={`${s.label} ${formatPaise(s.paise)}`} style={{ flex: `${s.paise} 1 0`, minWidth: 4, background: s.color, borderRadius: `${i === 0 ? 4 : 0}px ${i === segs.length - 1 ? "4px 4px" : "0 0"} ${i === 0 ? 4 : 0}px` }} />)}</div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-2">{segs.map((s) => <span key={s.label} className="inline-flex items-center gap-2"><span aria-hidden className="size-[11px] rounded-[3px]" style={{ background: s.color }} />{s.label} {formatPaise(s.paise)}</span>)}</div></>}
      </div>}
    </Panel>
    {c && <>
      <div className="flex flex-wrap gap-4">{tiles.map((t) => <div key={t.label} className="flex flex-[1_1_190px] flex-col gap-2 rounded-2xl border border-line bg-card px-5 py-[18px]"><Pill tone={t.tone}>{t.label}</Pill><span className="font-heading text-[30px] font-bold leading-[1.1]">{t.n}</span><span className="text-sm text-ink-2">{t.note}</span></div>)}</div>
      <Panel title={tr("Bills that need a look")}>
        {c.look.length === 0 ? <Quiet>{tr("None. Every bill of {a} is the same in both places.", { a: month })}</Quiet> : <div className="flex flex-col">{c.look.map((l, i) => (
          <div key={i} className="flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-[#f0ece4] py-[18px]">
            <div className="flex min-w-0 flex-[2_1_300px] flex-col gap-1"><span className="flex flex-wrap items-center gap-2.5"><b className="text-base font-[650]">{l.supplier}</b><Pill tone={KIND[l.kind].tone}>{tr(KIND[l.kind].label)}</Pill></span><span className="text-sm text-muted">{[l.billNo, l.date && dayMonth(l.date)].filter(Boolean).join(", ")}</span><span className="text-[15px]">{tr(WHY[l.why])}</span></div>
            <div className="grid w-[260px] grid-cols-2 gap-6">{([[tr("GST in KEPLIX"), l.ownPaise], [tr("GST on portal"), l.portalPaise]] as const).map(([k, v]) => <span key={k} className="flex flex-col gap-0.5"><span className="whitespace-nowrap text-[13px] text-muted">{k}</span><b className="whitespace-nowrap text-lg font-[650] tabular-nums">{v === null ? tr("Not there") : formatPaise(v)}</b></span>)}</div>
            {act(l)}
          </div>
        ))}</div>}
        {c.otherMonth.count > 0 && <Quiet>{tr("{a} more bills in the file are already in KEPLIX under another month.", { a: c.otherMonth.count })}</Quiet>}
      </Panel>
      {c.matched.length > 0 && <Panel title={tr("Bills that match")} note={tr(c.match.count === 1 ? "1 bill, the same in both places" : "{a} bills, the same in both places", { a: c.match.count })}>
        <Table label={tr("Bills that match")} minW={420} cols={[{ label: tr("Supplier"), w: 50 }, { label: tr("Bills"), w: 20, num: true }, { label: tr("GST"), w: 30, num: true }]} rows={c.matched.map((m) => ({ key: m.gstin, cells: [m.supplier, m.bills, formatPaise(m.gstPaise)] }))} foot={[tr("Total"), c.match.count, formatPaise(c.match.paise)]} />
      </Panel>}
    </>}
  </>;
}
