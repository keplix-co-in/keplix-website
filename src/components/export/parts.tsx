"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { monthIST, shiftMonth } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { monthLong } from "@/lib/caPackBook";

/** Small pieces of the "Export for CA" page, sized as on its board. */
export const BTN = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold text-ink no-underline hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-60";
export const DARK_BTN = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border px-[18px] text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60";
const icon = (d: string, size = 18, w = 1.8) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0"><path d={d} /></svg>;
export const DownIcon = () => icon("M12 4v11M7 11l5 5 5-5M5 20h14");
export const TickIcon = () => icon("M6 12.5l4 4 8-9");
export const WarnIcon = () => <span className="text-[#7a4b05]">{icon("M12 4.5l8.5 15h-17zM12 10v4.5M12 17v.2", 20)}</span>;
export const LinkBtn = ({ href, children, className = "" }: { href: string; children: ReactNode; className?: string }) =>
  /^https?:/.test(href) ? <a href={href} target="_blank" rel="noreferrer" className={`${BTN} ${className}`}>{children}</a> : <Link href={href} className={`${BTN} ${className}`}>{children}</Link>;
const PILL = { green: "bg-[#d8f3e1] text-[#135c32]", amber: "bg-[#fdf0c8] text-[#7a4b05]", red: "bg-[#fde0dc] text-[#9b1c1c]", blue: "bg-[#dde8fd] text-[#1d3f99]" } as const;
export type Tone = keyof typeof PILL;
export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => <span className={`inline-flex w-fit whitespace-nowrap rounded-full px-2.5 py-[3px] text-[13px] font-semibold ${PILL[tone]}`}>{children}</span>;
export const orDash = (paise: number) => (paise ? formatPaise(paise) : "–");

export interface TCol { label: string; w: number; num?: boolean }
/** The board's table. On a phone it scrolls sideways inside its own box. */
export function Table({ label, cols, rows, foot, minW }: { label: string; cols: TCol[]; rows: { key: string; cells: ReactNode[] }[]; foot?: ReactNode[]; minW: number }) {
  const side = (c: TCol) => (c.num ? "whitespace-nowrap text-right tabular-nums" : "text-left");
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full table-fixed border-separate border-spacing-0 text-sm leading-[1.4]" style={{ minWidth: minW }}>
        <colgroup>{cols.map((c, i) => <col key={i} style={{ width: `${c.w}%` }} />)}</colgroup>
        <thead><tr>{cols.map((c, i) => <th key={i} scope="col" className={`bg-sunken px-2.5 py-[9px] text-[13px] font-semibold text-ink-2 ${side(c)}`}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r, k) => { const line = k < rows.length - 1 ? "border-b border-[#f0ece4]" : ""; return <tr key={r.key}>{r.cells.map((x, i) => i === 0 ? <th key={i} scope="row" className={`break-words px-2.5 py-[11px] text-left font-[650] ${line}`}>{x}</th> : <td key={i} className={`break-words px-2.5 py-[11px] ${line} ${side(cols[i]!)}`}>{x}</td>)}</tr>; })}</tbody>
        {foot && <tfoot><tr>{foot.map((x, i) => <td key={i} className={`border-t border-line-strong bg-paper px-2.5 py-[11px] font-[650] ${side(cols[i]!)}`}>{x}</td>)}</tr></tfoot>}
      </table>
    </div>
  );
}

/** The month of the whole page: this month and the twelve before it. */
export function MonthMenu({ value, onPick }: { value: string; onPick: (m: string) => void }) {
  const tr = useT(); const [open, setOpen] = useState(false); const box = useRef<HTMLDivElement>(null); const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const months = Array.from({ length: 13 }, (_, i) => shiftMonth(monthIST(), -i));
  return (
    <div ref={box} className="relative">
      <button ref={btn} type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={BTN}>
        {icon("M4 6.5h16v13H4zM4 10.5h16M8 3.5v4M16 3.5v4")}<span className="sr-only">{tr("Month")}: </span>{monthLong(value)}{icon("M7 10l5 5 5-5", 16, 2)}
      </button>
      {open && <div role="group" aria-label={tr("Month")} className="absolute right-0 top-[calc(100%+6px)] z-30 flex max-h-[360px] w-[240px] flex-col overflow-y-auto rounded-xl border border-line bg-card p-1.5 shadow-lg max-sm:left-0 max-sm:right-auto">
        {months.map((m) => <button key={m} type="button" aria-pressed={m === value} onClick={() => { onPick(m); setOpen(false); btn.current?.focus(); }} className={`min-h-11 shrink-0 cursor-pointer rounded-lg px-3 text-left text-[15px] hover:bg-sunken ${m === value ? "bg-accent-soft font-semibold" : ""}`}>{monthLong(m)}</button>)}
      </div>}
    </div>
  );
}
