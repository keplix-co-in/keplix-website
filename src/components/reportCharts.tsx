"use client";
import { useState, type ReactNode } from "react";
import { useT } from "@/lib/i18n";

/** The graphs of the Reports page. Every graph has a legend or labels in words and a table behind it, so colour is never the only clue. */
export interface VBar { key: string; label: string; /** read out and used for the touch target */ say: string; values: { v: number; color: string }[]; top?: string }

/** Standing bars. "side" puts the values next to each other, "stack" on top of each other. A bar is a button: point at it or touch it to read its numbers. */
export function VBars({ label, bars, mode = "side", height = 180, selected, onSelect }: { label: string; bars: VBar[]; mode?: "side" | "stack"; height?: number; selected?: string; onSelect?: (key: string) => void }) {
  const [over, setOver] = useState<string | null>(null);
  const up = (b: VBar) => (mode === "stack" ? b.values.reduce((s, x) => s + Math.max(0, x.v), 0) : Math.max(0, ...b.values.map((x) => x.v)));
  const max = Math.max(1, ...bars.map(up)); const low = Math.max(0, ...bars.flatMap((b) => b.values.map((x) => -x.v)));
  const below = low > 0 ? Math.round(height / 5) : 0; const px = (v: number) => (v > 0 ? Math.max(2, Math.round((v / max) * (height - (mode === "stack" ? 22 : 0)))) : 0);
  const every = Math.ceil(bars.length / 13);
  return (
    <div role="group" aria-label={label} className="flex min-w-0 gap-1">
      {bars.map((b, i) => (
        <button key={b.key} type="button" aria-label={b.say} title={b.say} aria-pressed={onSelect ? selected === b.key : undefined} onClick={() => onSelect?.(b.key)} onMouseEnter={() => setOver(b.key)} onMouseLeave={() => setOver(null)}
          className={`flex min-w-0 flex-1 cursor-pointer flex-col items-stretch rounded-lg ${(onSelect && selected === b.key && mode === "side" && b.values.length > 1) || over === b.key ? "bg-[#f7f4ee]" : ""}`}>
          <span className="flex items-end justify-center gap-0.5 border-b border-[#8a8072] px-[6%]" style={{ height }}>
            {mode === "stack" ? (
              <span className="flex w-full max-w-[44px] flex-col items-center gap-0.5">
                {b.top && <span className="text-[13px] font-semibold leading-[18px] tabular-nums">{b.top}</span>}
                {[...b.values].reverse().filter((x) => x.v > 0).map((x, k) => <span key={x.color} className={`w-full ${k === 0 ? "rounded-t" : ""}`} style={{ height: px(x.v), background: x.color }} />)}
              </span>
            ) : b.values.map((x, k) => <span key={k} className={`w-full rounded-t ${b.values.length > 1 ? "max-w-[24px]" : "max-w-[44px]"}`} style={{ height: px(x.v), background: x.color }} />)}
          </span>
          {below > 0 && <span className="flex items-start justify-center gap-0.5 px-[6%]" style={{ height: below }}>{b.values.map((x, k) => <span key={k} className="w-full max-w-[44px] rounded-b" style={{ height: x.v < 0 ? Math.max(3, Math.round((-x.v / low) * below)) : 0, background: x.color }} />)}</span>}
          <span className="overflow-visible whitespace-nowrap py-1.5 text-center text-[13px] text-muted">{i % every === 0 ? b.label : "\u00a0"}</span>
        </button>
      ))}
    </div>
  );
}

export interface Part { key: string; label: string; v: number; color: string }
/** One bar cut into its parts, 2px apart. */
export function SplitBar({ parts, height, label }: { parts: Part[]; height: number; label: string }) {
  const shown = parts.filter((p) => p.v > 0); const total = shown.reduce((s, p) => s + p.v, 0);
  return (
    <div role="img" aria-label={label} className="flex w-full gap-0.5 overflow-hidden rounded-md" style={{ height }}>
      {total === 0 ? <span className="w-full bg-sunken" /> : shown.map((p) => <span key={p.key} title={p.label} className="min-w-[2px]" style={{ flexGrow: p.v, flexBasis: 0, background: p.color }} />)}
    </div>
  );
}

/** Lying bars with their words and number on the line above. */
export function LieBars({ rows }: { rows: { key: string; label: ReactNode; note?: string; right: string; v: number; color: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between gap-3 text-[15px]"><span className="min-w-0">{r.label}{r.note && <span className="ml-2 text-sm text-muted">{r.note}</span>}</span><span className="shrink-0 font-semibold tabular-nums">{r.right}</span></span>
          <span aria-hidden className="block h-2.5 overflow-hidden rounded-[5px] bg-sunken"><span className="block h-full rounded-[5px]" style={{ width: r.v > 0 ? `max(3px, ${(r.v / max) * 100}%)` : 0, background: r.color }} /></span>
        </li>
      ))}
    </ul>
  );
}

export const Legend = ({ items }: { items: { label: string; color: string }[] }) => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm">{items.map((x) => <li key={x.label} className="flex items-center gap-2"><span aria-hidden className="h-3 w-3 rounded-[3px]" style={{ background: x.color }} />{x.label}</li>)}</ul>
);

export interface TCol { label: string; right?: boolean }
export function PlainTable({ label, cols, rows, total }: { label: string; cols: TCol[]; rows: { key: string; cells: ReactNode[] }[]; total?: ReactNode[] }) {
  const cell = (c: TCol | undefined, i: number) => `px-2.5 py-[11px] ${i === 0 ? "pl-3.5" : ""} ${c?.right ? "whitespace-nowrap text-right tabular-nums" : "text-left"}`;
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table aria-label={label} className="w-full border-collapse text-[15px]">
        <thead><tr className="bg-sunken">{cols.map((c, i) => <th key={c.label} scope="col" className={`${cell(c, i)} text-[13px] font-semibold text-ink-2`}>{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.key} className="border-t border-line-soft">{r.cells.map((x, i) => <td key={i} className={cell(cols[i], i)}>{x}</td>)}</tr>)}</tbody>
        {total && <tfoot><tr className="border-t border-line-strong bg-[#faf8f4] font-semibold">{total.map((x, i) => <td key={i} className={cell(cols[i], i)}>{x}</td>)}</tr></tfoot>}
      </table>
    </div>
  );
}
export function TableFold({ children }: { children: ReactNode }) {
  const tr = useT();
  return <details className="group"><summary className="inline-flex min-h-10 cursor-pointer items-center text-sm font-semibold underline underline-offset-4">{tr("See as a table")}</summary><div className="pt-2">{children}</div></details>;
}
