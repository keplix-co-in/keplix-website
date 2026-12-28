"use client";
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { PERIODS, periodRange, rangeProblem, type PeriodKey, type Range } from "@/lib/reportPeriod";
import { Button, Field, Input } from "@/components/ui";

/** The only date choice on the page: every number, graph and download follows it. */
export function PeriodMenu({ value, range, name, onPick }: { value: PeriodKey; range: Range; name: string; onPick: (key: PeriodKey, r: Range) => void }) {
  const tr = useT(); const [open, setOpen] = useState(false); const [own, setOwn] = useState(false); const [d, setD] = useState<Range>(range); const [bad, setBad] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null); const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const done = (k: PeriodKey, r: Range) => { onPick(k, r); setOpen(false); btn.current?.focus(); };
  const show = () => { const p = rangeProblem(d); setBad(p); if (!p) done("custom", d); };
  return (
    <div ref={box} className="relative print:hidden">
      <button ref={btn} type="button" aria-expanded={open} onClick={() => { setOpen((o) => !o); setOwn(value === "custom"); setD(range); setBad(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line-strong bg-card px-4 text-[15px] font-semibold hover:bg-sunken">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M4 6.5h16v13H4zM4 10.5h16M8 3.5v4M16 3.5v4" /></svg>
        <span className="sr-only">{tr("Dates")}: </span>{name}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 10l5 5 5-5" /></svg>
      </button>
      {open && (
        <div role="group" aria-label={tr("Dates")} className="absolute left-0 top-[calc(100%+6px)] z-30 flex w-[280px] flex-col rounded-xl border border-line bg-card p-1.5 shadow-lg">
          {PERIODS.map((p) => {
            const on = p.key === "custom" ? own : !own && value === p.key;
            return <button key={p.key} type="button" aria-pressed={on} onClick={() => (p.key === "custom" ? setOwn(true) : done(p.key, periodRange(p.key)))} className={`min-h-11 rounded-lg px-3 text-left text-[15px] hover:bg-sunken ${on ? "bg-accent-soft font-semibold" : ""}`}>{tr(p.label)}</button>;
          })}
          {own && (
            <div className="flex flex-col gap-2.5 px-3 py-2">
              <Field label={tr("From")}><Input type="date" value={d.from} max={d.to || undefined} onChange={(e) => setD({ ...d, from: e.target.value })} /></Field>
              <Field label={tr("To")}><Input type="date" value={d.to} onChange={(e) => setD({ ...d, to: e.target.value })} /></Field>
              {bad && <span role="alert" className="text-sm font-semibold text-bad">{tr(bad)}</span>}
              <Button onClick={show}>{tr("Show")}</Button>
            </div>
          )}
          <span className="px-3 py-2 text-[13px] text-muted">{tr("One date changes the whole page.")}</span>
        </div>
      )}
    </div>
  );
}
