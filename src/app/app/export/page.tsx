"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLang, useT, tk } from "@/lib/i18n";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, ErrorState, Loading } from "@/components/ui";
import { NoAccess, Page } from "@/components/work";
import { BUY_DEFAULTS, toTallyXml, type Row } from "@/lib/exportFiles";
import { toXlsx, zip } from "@/lib/xlsx";
import { saveExcel, savePdf } from "@/lib/reportPrint";
import { MAX_2B, read2b } from "@/lib/gstr2b";
import { caBook, fixRows, isRegular, monthLong, monthName, type MonthData } from "@/lib/caPackBook";
import { errorText } from "@/lib/serverText";
import { monthIST, shiftMonth, todayIST } from "@/lib/dates";
import { BTN, MonthMenu } from "@/components/export/parts";
import { StatusStrip, dayMonth } from "@/components/export/StatusStrip";
import { PackTab, type AllNames, type FileKind } from "@/components/export/PackTab";
import { CheckTab } from "@/components/export/CheckTab";
import { GstTab } from "@/components/export/GstTab";

const TABS = [["pack", tk("Month pack")], ["check", tk("Check purchases")], ["gst", tk("GST summary")]] as const;
type Tab = (typeof TABS)[number][0];
const SELL_DEFAULTS = { sales: "Sales - Service and Parts", cgst: "Output CGST 9%", sgst: "Output SGST 9%", igst: "Output IGST 18%", cash: "Cash", bank: "Bank - UPI", roundoff: "Round Off", debtors: "Sundry Debtors" };
const save = (name: string, type: string, data: BlobPart) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); };
const istDay = (iso: string) => (iso ? new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) : "");
const lastDay = (m: string) => `${m}-${String(new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate()).padStart(2, "0")}`;

/** Everything the page shows and every file it makes comes from this one load. */
async function loadMonth(m: string): Promise<MonthData> {
  const from = `${m}-01`; const to = lastDay(m);
  const [pack, gst, sold, pays] = await Promise.all([api.caPack(m), api.gstReport(m, m), api.billsExport({ from, to }), api.payments({ status: "confirmed", from, to })]);
  const receipts = pays.map((p) => ({ date: istDay(p.createdAt ?? ""), billNumber: p.bill?.invoiceNo ?? p.bill?.number ?? "", customer: p.bill?.customer?.name ?? "", method: p.method, utr: p.utr ?? "", amountPaise: p.amountPaise }) as Row);
  return { pack, gst, bills: sold.bills, notes: sold.creditNotes, receipts };
}

/** Finance board "Export for CA": the month pack, the check against GSTR-2B and the GST summary. Owner and accountant. */
export default function ExportForCa() {
  const tr = useT(); const lang = useLang(); const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("reports.view"); const owner = can("roles.manage");
  const [tab, setTab] = useState<Tab>("pack"); const [month, setMonth] = useState(shiftMonth(monthIST(), -1));
  const [busy, setBusy] = useState(false); const [packed, setPacked] = useState<string | null>(null); const [ask, setAsk] = useState<string | null>(null); const [err, setErr] = useState<unknown>(null); const [problems, setProblems] = useState<string[]>([]); const [bad2b, setBad2b] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["ca-month", month], queryFn: () => loadMonth(month), enabled: allowed });
  const hist = useQuery({ queryKey: ["export", "history"], queryFn: () => api.exportHistory(), enabled: allowed });
  const ledgers = useQuery({ queryKey: ["tally-ledgers"], queryFn: () => api.tallyLedgers(), enabled: allowed });
  const again = () => qc.invalidateQueries({ queryKey: ["ca-month"] });
  const mark = useMutation({ mutationFn: api.markCaMonth, onSuccess: again });
  const saveCa = useMutation({ mutationFn: api.saveCa, onSuccess: again });
  const saveNames = useMutation({ mutationFn: (n: Record<string, string>) => api.saveTallyLedgers(n), onSuccess: () => qc.invalidateQueries({ queryKey: ["tally-ledgers"] }) });
  if (!allowed) return <Page><NoAccess need={tr("Export for CA")} role={me?.role.name} person={me?.user.name} /></Page>;

  const pick = (m: string) => { setMonth(m); setErr(null); setProblems([]); setBad2b(null); setAsk(null); mark.reset(); saveCa.reset(); };
  const names = { ...SELL_DEFAULTS, ...BUY_DEFAULTS, ...(ledgers.data ?? {}) } as AllNames;
  const garage = me?.garage.name ?? "KEPLIX";
  const book = (d: MonthData) => caBook(d, garage, tr);
  const tally = (d: MonthData) => toTallyXml({ sales: d.bills, receipts: d.receipts, credit: d.notes, buying: d.pack }, names);
  /** Runs one download and writes it down. The month is fixed at the start, so changing it meanwhile cannot mix two months. */
  const run = async (formats: string[], make: () => Promise<void> | void, sent?: { sentTo: string; email: string }) => {
    setBusy(true); setErr(null); setProblems([]);
    try {
      await make();
      await api.logExport({ month, formats, by: me?.user.name ?? "", kind: sent ? "share" : "download", ...(sent ?? {}) });
      void qc.invalidateQueries({ queryKey: ["export", "history"] }); if (sent) void again();
      return true;
    } catch (e) { setErr(e); return false; } finally { setBusy(false); }
  };
  const makePack = async (d: MonthData) => {
    const files: Record<string, string | Uint8Array> = { [`keplix-${month}.xlsx`]: toXlsx(book(d)), [`tally-${month}.xml`]: tally(d) };
    if (isRegular(d.pack)) { const g = await api.gstr1(month); files[`gstr1-${month}.json`] = JSON.stringify(g.file); setProblems(g.problems); }
    save(`keplix-month-pack-${month}.zip`, "application/zip", zip(files)); setPacked(month);
  };
  const one = (d: MonthData, k: FileKind) => {
    if (k === "Excel") return run(["Excel"], () => saveExcel(book(d)));
    if (k === "PDF") { if (!savePdf(book(d), lang)) { setErr(new Error(tr("Your browser stopped the print window. Allow pop-ups for this site and try again."))); return; } return run(["PDF"], () => {}); }
    if (k === "Tally") return run(["Tally file"], () => save(`tally-${month}.xml`, "application/xml", tally(d)));
    return run(["GSTR-1"], async () => { const g = await api.gstr1(month); setProblems(g.problems); save(`gstr1-${month}.json`, "application/json", JSON.stringify(g.file)); });
  };
  /** A mail link cannot carry a file, so the pack is downloaded first and the letter says to attach it. Only the person knows if the mail went, so the page asks. */
  const email = async (d: MonthData) => {
    const { ca } = d.pack; const label = monthLong(month);
    if (!(await run(["Month pack"], () => makePack(d)))) return;
    setAsk(month);
    window.location.href = `mailto:${ca.email}?subject=${encodeURIComponent(tr("{a}: month pack for {b}", { a: garage, b: label }))}&body=${encodeURIComponent(tr("Hello {a}, please find the month pack for {b} attached. It has the sales, purchases and expenses, with a file for Tally.", { a: ca.name, b: label }))}`;
  };
  const sentYes = async (d: MonthData) => { const { ca } = d.pack; if (await run(["Month pack"], () => {}, { sentTo: ca.name || ca.email, email: ca.email })) setAsk(null); };
  const give2b = async (f: File) => {
    setBad2b(null); setBusy(true);
    try {
      const r = f.size > 20_000_000 ? ({ ok: false, why: "not2b" } as const) : read2b(await f.text());
      if (!r.ok) { setBad2b(r.why === "tooMany" ? tr("This file has more than {a} bills. Please ask us for help.", { a: MAX_2B }) : r.why === "empty" ? tr("There are no supplier bills in this file.") : tr("This is not a GSTR-2B JSON file. On the GST portal open GSTR-2B and choose Download JSON.")); return; }
      if (r.month && r.month !== month) { setBad2b(tr("This file is for {a}. Choose the file for {b}.", { a: monthLong(r.month), b: monthLong(month) })); return; }
      await api.saveGstr2b({ month, gstin: r.gstin, rows: r.rows }); await again();
    } catch (e) { setBad2b(errorText(tr, e)); } finally { setBusy(false); }
  };
  const d = q.data; const fixes = d ? fixRows(d.pack, tr) : [];
  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1"><h1 className="m-0 font-heading text-[32px] font-bold leading-tight tracking-[-0.025em]!">{tr("Export for CA")}</h1><span className="text-[15px] text-muted">{tr("{a}, shown as on {b}", { a: monthLong(month), b: dayMonth(todayIST()) })}</span></div>
        <div className="flex flex-wrap gap-2.5"><Link href="/app/reports" className={BTN}>{tr("Reports")}</Link><MonthMenu value={month} onPick={pick} /></div>
      </div>
      {(q.isLoading || ledgers.isLoading) && <Loading />}
      {q.isError && !d && <ErrorState what={tr("Export for CA")} error={q.error} onRetry={() => void q.refetch()} />}
      {ledgers.isError && !ledgers.data && <ErrorState what={tr("Names used in Tally")} error={ledgers.error} onRetry={() => void ledgers.refetch()} />}
      <ErrorNote error={err ?? mark.error ?? saveCa.error ?? saveNames.error ?? (ledgers.data ? ledgers.error : null) ?? hist.error} />
      {problems.length > 0 && <div role="alert" className="flex flex-col gap-1 rounded-2xl border border-line bg-card p-5 text-sm"><b>{tr("Fix these before filing:")}</b>{problems.map((p) => <span key={p}>{p}</span>)}</div>}
      {/* without the garage's own names the Tally file would make new ledgers */}
      {d && ledgers.data && <>
        <StatusStrip key={`strip-${month}`} pack={d.pack} fixes={fixes.length} busy={busy} packDone={packed === month} saving={mark.isPending || saveCa.isPending} onPack={() => void run(["Month pack"], () => makePack(d))} onEmail={() => void email(d)} askSent={ask === month} onSent={(yes) => { if (yes) void sentYes(d); else setAsk(null); }} onMark={(step, done) => mark.mutate({ month, step, done })} onCa={(c) => saveCa.mutateAsync(c)} />
        <div role="group" aria-label={tr("Page tabs")} className="flex max-w-full gap-1 self-start overflow-x-auto rounded-[14px] bg-sunken p-1">{TABS.map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={`min-h-[42px] shrink-0 cursor-pointer whitespace-nowrap rounded-[10px] border-0 px-3 text-[15px] font-semibold sm:px-[18px] ${tab === k ? "bg-ink text-paper" : "bg-transparent text-ink-2"}`}>{tr(l)}</button>)}</div>
        {tab === "pack" && <PackTab key={`pack-${month}`} data={d} fixes={fixes} names={names} history={hist.data ?? []} owner={owner} busy={busy} saving={saveNames.isPending} onFile={(k) => void one(d, k)} onNames={(n) => saveNames.mutateAsync(n)} />}
        {tab === "check" && <CheckTab pack={d.pack} busy={busy} problem={bad2b} onFile={(f) => void give2b(f)} />}
        {tab === "gst" && <GstTab pack={d.pack} gst={d.gst} onCheck={() => setTab("check")} />}
      </>}
    </div>
  );
}
