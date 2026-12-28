"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useLang, useT, tk } from "@/lib/i18n";
import type { Book } from "@/lib/reportBook";
import { saveExcel, savePdf } from "@/lib/reportPrint";

const FORMATS = [
  { key: "excel", label: tk("Excel"), note: tk("Tables and graphs you can edit") },
  { key: "pdf", label: tk("PDF"), note: tk("Opens the print window. Pick Save as PDF.") },
] as const;
const MENU = 270;
type Format = (typeof FORMATS)[number]["key"];

const Icon = ({ d }: { d: string }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>;

/** One Download button with the format next to it. The format is remembered while the page is open. */
export function DownloadMenu({ book, disabled }: { book: () => Book; disabled?: boolean }) {
  const tr = useT(); const lang = useLang(); const id = useId();
  const [format, setFormat] = useState<Format>("excel"); const [open, setOpen] = useState(false); const [blocked, setBlocked] = useState(false); const [left, setLeft] = useState(false);
  const box = useRef<HTMLDivElement>(null); const pick = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); pick.current?.focus(); } };
    document.addEventListener("mousedown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const go = () => { setOpen(false); setBlocked(false); if (format === "excel") saveExcel(book()); else setBlocked(!savePdf(book(), lang)); };
  // the buttons can wrap to the left edge of the page; open to the right there so the menu is never cut off
  const toggle = () => { setLeft((box.current?.getBoundingClientRect().right ?? 0) < MENU + 16); setOpen((o) => !o); };
  const now = FORMATS.find((f) => f.key === format)!;
  return (
    <div ref={box} className="relative flex flex-col items-end gap-1 print:hidden">
      <div className="flex">
        <button type="button" onClick={go} disabled={disabled} className="inline-flex min-h-11 items-center gap-2 rounded-l-[10px] border border-line-strong bg-card px-4 text-[15px] font-semibold hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-60">
          <Icon d="M12 4v11M7 11l5 5 5-5M5 20h14" />{tr("Download")}
        </button>
        <button ref={pick} type="button" onClick={toggle} disabled={disabled} aria-expanded={open} aria-controls={id} aria-label={tr("File type: {a}. Change", { a: tr(now.label) })}
          className="-ml-px inline-flex min-h-11 items-center gap-1.5 rounded-r-[10px] border border-line-strong bg-card px-3 text-[15px] font-semibold text-ink-2 hover:bg-sunken disabled:cursor-not-allowed disabled:opacity-60">
          {tr(now.label)}<Icon d="M7 10l5 5 5-5" />
        </button>
      </div>
      {open && (
        <div id={id} role="group" aria-label={tr("File type")} style={{ width: MENU }} className={`absolute top-[calc(100%+6px)] z-30 flex flex-col rounded-xl border border-line bg-card p-1.5 shadow-lg ${left ? "left-0" : "right-0"}`}>
          {FORMATS.map((f) => (
            <button key={f.key} type="button" aria-pressed={f.key === format} onClick={() => { setFormat(f.key); setOpen(false); pick.current?.focus(); }} className={`flex flex-col gap-0.5 rounded-lg px-3 py-2.5 text-left hover:bg-sunken ${f.key === format ? "bg-accent-soft" : ""}`}>
              <span className="text-[15px] font-semibold">{tr(f.label)}</span><span className="text-[13px] text-muted">{tr(f.note)}</span>
            </button>
          ))}
        </div>
      )}
      {blocked && <span role="alert" className="max-w-[270px] text-right text-[13px] font-semibold text-bad">{tr("Your browser blocked the print window. Allow pop-ups for this page and try again.")}</span>}
    </div>
  );
}
