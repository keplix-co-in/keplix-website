"use client";
import { useState } from "react";
import { useT, tk } from "@/lib/i18n";
import { formatPaise } from "@/lib/money";
import type { ExportLogRow } from "@/lib/caPack";
import { tallyCounts, type BuyNames, type TallyNames } from "@/lib/exportFiles";
import { isRegular, monthName, unpaidBills, type FixRow, type MonthData } from "@/lib/caPackBook";
import { Panel, Quiet } from "@/components/report/parts";
import { BTN, DownIcon, LinkBtn, Pill, Table, WarnIcon, orDash } from "./parts";
import { dayMonth } from "./StatusStrip";

export type FileKind = "Excel" | "PDF" | "Tally" | "GSTR-1";
export type AllNames = TallyNames & BuyNames;
const FIELDS: [keyof AllNames, string][] = [["sales", tk("Labour and parts sold")], ["cgst", tk("CGST collected")], ["sgst", tk("SGST collected")], ["igst", tk("IGST collected")], ["debtors", tk("Group for customers")], ["purchase", tk("Parts bought")], ["incgst", tk("CGST paid to suppliers")], ["insgst", tk("SGST paid to suppliers")], ["inigst", tk("IGST paid to suppliers")], ["creditors", tk("Group for suppliers")], ["freight", tk("Freight")], ["tds", tk("TDS kept from suppliers")], ["salary", tk("Salaries")], ["salarydue", tk("Salary still to pay")], ["advances", tk("Staff advances")], ["owner", tk("Paid by the owner")], ["cash", tk("Cash")], ["bank", tk("Bank and UPI")], ["roundoff", tk("Round off")]];

export function PackTab({ data, fixes, names, history, owner, busy, saving, onFile, onNames }: {
  data: MonthData; fixes: FixRow[]; names: AllNames; history: ExportLogRow[]; owner: boolean; busy: boolean; saving: boolean;
  onFile: (k: FileKind) => void; onNames: (n: Record<string, string>) => Promise<unknown>;
}) {
  const tr = useT(); const [edit, setEdit] = useState<Record<string, string> | null>(null);
  const p = data.pack; const month = monthName(p.month); const regular = isRegular(p);
  const count = tallyCounts({ sales: data.bills, receipts: data.receipts, credit: data.notes, buying: p }, names);
  const hidden = tr("Hidden");
  const lists: { title: string; fresh?: boolean; rows: [string, string | number][] }[] = [
    { title: tr("Money coming in"), rows: [[tr("Sales bills"), data.bills.filter((b) => b.status !== "cancelled").length], [tr("Payments received"), data.receipts.length], [tr("Credit notes"), data.notes.length], [tr("Unpaid bills"), unpaidBills(data.bills).length], [tr("HSN summary"), tr(data.gst.hsn.length === 1 ? "1 code" : "{a} codes", { a: data.gst.hsn.length })], ...(regular ? [[tr("GSTR-1 file"), 1] as [string, number]] : [])] },
    { title: tr("Money going out"), fresh: true, rows: [[tr("Purchase bills"), p.purchases.length], [tr("Payments to suppliers"), p.payments.length], [tr("Goods sent back"), p.returns.length], [tr("Expenses"), p.expenses.length], [tr("Salaries"), p.payHidden ? hidden : p.salaries.length], [tr("Staff advances"), p.payHidden ? hidden : p.advances.length], [tr("Cash to bank and owner's money"), (p.cash ?? []).length]] },
    { title: tr("Ready for Tally"), rows: [[tr("Sales and receipts"), count.sales], [tr("Purchases and payments"), count.purchases], [tr("Expenses and salaries"), count.expenses], [tr("Notes and advances"), count.notes], [tr("Cash to bank and owner's money"), count.cash], [tr("Total entries"), count.total]] },
  ];
  const sorted = [...p.purchases].sort((a, b) => b.date.localeCompare(a.date)); const few = sorted.length > 5 ? sorted.slice(0, 4) : sorted; const rest = sorted.slice(few.length);
  const add = (list: typeof sorted, f: (x: (typeof sorted)[number]) => number) => list.reduce((s, x) => s + f(x), 0);
  const amounts = (list: typeof sorted) => [formatPaise(add(list, (x) => x.taxablePaise)), orDash(add(list, (x) => x.cgstPaise + x.sgstPaise)), orDash(add(list, (x) => x.igstPaise)), formatPaise(add(list, (x) => x.totalPaise))];
  const nameRows: [string, string, string][] = [
    [tr("Labour and parts sold"), names.sales, tr("Sales")], [tr("GST collected"), [names.cgst, names.sgst].join(", "), tr("Sales")], [tr("Parts bought"), names.purchase, tr("Purchase")],
    [tr("GST paid to suppliers"), [names.incgst, names.insgst, names.inigst].join(", "), tr("Purchase")], [tr("Supplier payments"), tr("Supplier name"), tr("Payment")], [tr("Expenses"), tr("Expense name"), tr("Payment")],
    [tr("Salaries"), names.salary, tr("Journal")], [tr("Cash and UPI"), [names.cash, names.bank].join(", "), tr("Receipt, Payment")],
    [tr("Cash put in the bank"), [names.bank, names.cash].join(", "), tr("Contra")], [tr("Owner's own money"), names.owner, tr("Receipt, Payment")]];
  const files: FileKind[] = ["Excel", "PDF", "Tally", ...(regular ? ["GSTR-1" as const] : [])];
  const saveNames = async () => { if (!edit) return; try { await onNames(edit); setEdit(null); } catch { /* the page shows the reason */ } };
  return <>
    {fixes.length > 0 && (
      <Panel title={tr("Fix these first")} note={tr("You can still download. The same list goes in the pack, so your CA knows.")}>
        <div className="flex flex-col">{fixes.map((f) => (
          <div key={f.key} className="flex flex-wrap items-center gap-3.5 border-t border-[#f0ece4] py-3.5"><WarnIcon /><span className="flex min-w-0 flex-[1_1_200px] flex-col"><span className="text-[15px] font-[650]">{f.title}</span><span className="text-sm text-muted">{f.note}</span></span><LinkBtn href={f.href}>{f.action}</LinkBtn></div>
        ))}</div>
      </Panel>
    )}
    <Panel title={tr("What is inside the pack")} note={tr("Every bill has its number, date, GSTIN and tax split, so nothing is typed again.")} action={<div className="flex flex-wrap gap-2">{files.map((k) => <button key={k} type="button" disabled={busy} onClick={() => onFile(k)} className={BTN}><DownIcon />{k}</button>)}</div>}>
      <div className="flex flex-wrap gap-x-10 gap-y-6">{lists.map((l) => (
        <div key={l.title} className="flex flex-[1_1_260px] flex-col"><div className="flex min-h-[30px] items-center gap-2"><h4 className="m-0 font-sans text-[15px] font-[650] tracking-normal">{l.title}</h4>{l.fresh && <Pill tone="blue">{tr("New")}</Pill>}</div>
          {l.rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-t border-[#f0ece4] py-2.5 text-[15px]"><span>{k}</span><span className="tabular-nums">{v}</span></div>)}</div>
      ))}</div>
      {p.payHidden && <Quiet>{tr("Your role does not show salaries and advances, so they are not in the files you make.")}</Quiet>}
    </Panel>
    <Panel title={tr("Purchase bills")} note={sorted.length === 0 ? undefined : rest.length ? tr("The latest bills of {a}. All {b} go in the pack.", { a: month, b: sorted.length }) : tr("All bills of {a}.", { a: month })} action={<LinkBtn href="/app/purchases">{tr("Open purchases")}</LinkBtn>}>
      {sorted.length === 0 ? <Quiet>{tr("No purchase bills in {a}.", { a: month })}</Quiet> : <Table label={tr("Purchase bills")} minW={900} cols={[{ label: tr("Supplier"), w: 22 }, { label: tr("Bill"), w: 22 }, { label: tr("Date"), w: 10 }, { label: tr("Before GST"), w: 14, num: true }, { label: tr("CGST + SGST"), w: 12, num: true }, { label: tr("IGST"), w: 9, num: true }, { label: tr("Total"), w: 11, num: true }]}
        rows={[...few.map((x) => ({ key: x.id, cells: [x.supplier, [x.no, x.billNo].filter(Boolean).join(", "), dayMonth(x.date, true), ...amounts([x])] })), ...(rest.length ? [{ key: "rest", cells: [tr("{a} more bills", { a: rest.length }), "", "", ...amounts(rest)] }] : [])]}
        foot={[tr("Total"), tr(sorted.length === 1 ? "1 bill" : "{a} bills", { a: sorted.length }), "", ...amounts(sorted)]} />}
    </Panel>
    <Panel title={tr("Names used in Tally")} note={tr("Your CA can change these once. They stay the same every month.")} action={owner && !edit ? <button type="button" className={BTN} onClick={() => setEdit({ ...names })}>{tr("Change names")}</button> : undefined}>
      {edit ? <>
        <p className="m-0 text-sm text-ink-2">{tr("Type the exact names your CA uses in Tally. A name Tally does not have yet is made by the file.")}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{FIELDS.map(([k, l]) => <label key={k} className="flex flex-col gap-1.5 text-sm font-semibold">{tr(l)}<input maxLength={60} value={edit[k] ?? ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} className="min-h-11 rounded-xl border border-line-strong bg-card px-3 text-[15px] font-normal" /></label>)}</div>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={saving || Object.values(edit).some((v) => !v.trim())} onClick={() => void saveNames()} className={`${BTN} !border-accent !bg-accent !text-white`}>{tr("Save names")}</button><button type="button" onClick={() => setEdit(null)} className={BTN}>{tr("Cancel")}</button></div>
      </> : <Table label={tr("Names used in Tally")} minW={640} cols={[{ label: tr("In KEPLIX"), w: 34 }, { label: tr("Name in Tally"), w: 40 }, { label: tr("Kind of entry"), w: 26 }]} rows={nameRows.map(([a, b, c]) => ({ key: a, cells: [a, b, c] }))} />}
      {!owner && <Quiet>{tr("Only the owner changes ledger names.")}</Quiet>}
      <details className="text-sm"><summary className="cursor-pointer py-2 font-semibold">{tr("How to put the file in Tally")}</summary>
        <ol className="m-0 flex list-decimal flex-col gap-1 pl-5 pt-1 leading-normal"><li>{tr("Download the Tally file from here.")}</li><li>{tr("In TallyPrime: Import, then Transactions, then choose this file.")}</li><li>{tr("Set “Behaviour of import” to “Combine opening balance” or “Ignore duplicates”, then accept.")}</li><li>{tr("Check that Tally shows {a} entries, the same as here.", { a: count.total })}</li></ol></details>
    </Panel>
    <Panel title={tr("Past exports")} note={tr("Every download is written down with the name of the person.")}>
      {history.length === 0 ? <Quiet>{tr("No exports yet.")}</Quiet> : <Table label={tr("Past exports")} minW={640} cols={[{ label: tr("Made on"), w: 22 }, { label: tr("What"), w: 34 }, { label: tr("Made by"), w: 22 }, { label: tr("Sent to"), w: 22 }]}
        rows={history.map((x, i) => ({ key: `${x.at}-${i}`, cells: [new Date(x.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }), `${x.formats.map((f) => tr(f)).join(", ")}, ${monthName(x.month)}`, x.by, x.sentTo || tr("Downloaded")] }))} />}
    </Panel>
  </>;
}
