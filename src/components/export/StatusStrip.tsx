"use client";
import { useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n";
import { todayIST, monthIST, shiftMonth } from "@/lib/dates";
import type { CaPack } from "@/lib/caPack";
import { isRegular, monthName } from "@/lib/caPackBook";
import { DARK_BTN, DownIcon, TickIcon } from "./parts";

export const dayMonth = (iso: string, short = false) => new Date(iso.length === 10 ? `${iso}T00:00:00+05:30` : iso).toLocaleDateString("en-IN", { day: "numeric", month: short ? "short" : "long", timeZone: "Asia/Kolkata" });
/** Days from one date to another, both YYYY-MM-DD. */
export const daysTo = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function StatusStrip({ pack, fixes, busy, packDone, saving, askSent, onPack, onEmail, onSent, onMark, onCa }: {
  pack: CaPack; fixes: number; busy: boolean; packDone: boolean; saving: boolean; askSent: boolean;
  onPack: () => void; onEmail: () => void; onSent: (yes: boolean) => void; onMark: (step: "gstr1" | "closed", done: boolean) => void; onCa: (c: { name: string; email: string }) => Promise<unknown>;
}) {
  const tr = useT(); const [form, setForm] = useState(false); const [ca, setCa] = useState(pack.ca);
  const name = monthName(pack.month); const regular = isRegular(pack); const st = pack.status; const look = pack.check?.look.length ?? 0;
  const running = pack.month >= monthIST();
  const title = running ? tr("{a} is not over yet", { a: name }) : fixes === 0 ? tr("{a} is ready for your CA", { a: name }) : tr(fixes === 1 ? "{a} is ready, with 1 thing to fix" : "{a} is ready, with {b} things to fix", { a: name, b: fixes });
  const due = `${shiftMonth(pack.month, 1)}-20`; const days = daysTo(todayIST(), due);
  const dueText = !regular ? tr("This garage is not on regular GST, so there is no GSTR-3B to file from here.")
    : days < 0 ? tr("GSTR-3B was due on {a}.", { a: dayMonth(due) }) : days === 0 ? tr("GSTR-3B is due today.") : tr(days === 1 ? "GSTR-3B is due on {a}, tomorrow." : "GSTR-3B is due on {a}, {b} days from now.", { a: dayMonth(due), b: days });
  const steps: { key: string; title: string; note: string; done: boolean; mark?: "gstr1" | "closed" }[] = [
    ...(regular ? [
      { key: "gstr1", title: tr("Sales filed"), note: st.gstr1At ? tr("GSTR-1 sent on {a}", { a: dayMonth(st.gstr1At) }) : tr("GSTR-1 not marked as sent"), done: !!st.gstr1At, mark: "gstr1" as const },
      { key: "check", title: tr("Check purchases"), note: !pack.check ? tr("GSTR-2B file not given yet") : look ? tr(look === 1 ? "1 bill needs a look" : "{a} bills need a look", { a: look }) : tr("All bills match"), done: !!pack.check && look === 0 },
    ] : []),
    { key: "pack", title: tr("Send the month pack"), note: st.packAt ? tr("Sent on {a}", { a: dayMonth(st.packAt) }) : tr("Not sent yet"), done: !!st.packAt },
    { key: "closed", title: tr("CA closes the month"), note: st.closedAt ? tr("{a} closed on {b}", { a: name, b: dayMonth(st.closedAt, true) }) : st.prevClosedAt ? tr("{a} closed on {b}", { a: monthName(st.prevMonth), b: dayMonth(st.prevClosedAt, true) }) : tr("Not closed yet"), done: !!st.closedAt, mark: "closed" as const },
  ];
  const now = steps.findIndex((s) => !s.done);
  const submit = async (e: FormEvent) => { e.preventDefault(); try { await onCa({ name: ca.name.trim(), email: ca.email.trim() }); setForm(false); } catch { /* the page shows the reason */ } };
  const openForm = () => { setCa(pack.ca); setForm(true); };
  const input = "min-h-11 w-full rounded-xl border border-[#6b6458] bg-[#26221b] px-3 text-[15px] text-paper";
  const small = "cursor-pointer border-0 bg-transparent p-0 py-1 text-left text-[13px] font-semibold text-paper underline underline-offset-2 disabled:opacity-60";
  return (
    <section aria-label={title} className="flex flex-col gap-[22px] rounded-[20px] bg-ink px-5 py-6 text-paper sm:px-7 sm:py-[26px]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5"><h2 className="m-0 font-heading text-2xl font-bold leading-[1.2] text-paper sm:text-[28px]">{title}</h2><span className="text-[15px] text-[#e0dacd]">{dueText}</span></div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" disabled={busy} onClick={onPack} className={`${DARK_BTN} border-accent bg-accent text-white hover:brightness-110`}>{packDone ? <TickIcon /> : <DownIcon />}{busy ? tr("Preparing…") : packDone ? tr("Pack downloaded") : tr("Download month pack")}</button>
          <button type="button" disabled={busy} onClick={() => (pack.ca.email ? onEmail() : openForm())} className={`${DARK_BTN} border-[#6b6458] bg-transparent text-paper hover:bg-[#26221b]`}>{pack.ca.name ? tr("Email to {a}", { a: pack.ca.name }) : tr("Email to your CA")}</button>
          {pack.ca.email && !form && <button type="button" onClick={openForm} className={small}>{tr("Change CA")}</button>}
        </div>
      </div>
      {askSent && (
        <div role="status" className="flex flex-wrap items-center gap-3 border-t border-[#3b362f] pt-5">
          <span className="mr-auto text-[15px]">{tr("The pack is downloaded. Attach it to the mail. Did you send the mail to {a}?", { a: pack.ca.name || pack.ca.email })}</span>
          <button type="button" disabled={busy} onClick={() => onSent(true)} className={`${DARK_BTN} border-paper bg-paper text-ink`}>{tr("Yes, I sent it")}</button>
          <button type="button" disabled={busy} onClick={() => onSent(false)} className={`${DARK_BTN} border-[#6b6458] bg-transparent text-paper`}>{tr("Not yet")}</button>
        </div>
      )}
      {form && (
        <form onSubmit={(e) => void submit(e)} className="flex flex-wrap items-end gap-3 border-t border-[#3b362f] pt-5">
          <label className="flex flex-[1_1_200px] flex-col gap-1.5 text-sm font-semibold">{tr("Name of your CA")}<input required maxLength={80} value={ca.name} onChange={(e) => setCa({ ...ca, name: e.target.value })} className={input} /></label>
          <label className="flex flex-[1_1_240px] flex-col gap-1.5 text-sm font-semibold">{tr("CA email")}<input required type="email" value={ca.email} onChange={(e) => setCa({ ...ca, email: e.target.value })} className={input} /></label>
          <button type="submit" disabled={saving} className={`${DARK_BTN} border-paper bg-paper text-ink`}>{tr("Save")}</button>
          <button type="button" onClick={() => setForm(false)} className={`${DARK_BTN} border-[#6b6458] bg-transparent text-paper`}>{tr("Cancel")}</button>
        </form>
      )}
      <ol className="m-0 flex list-none flex-wrap gap-[18px] border-t border-[#3b362f] p-0 pt-5">
        {steps.map((s, i) => (
          <li key={s.key} className="flex flex-[1_1_200px] items-start gap-3">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${s.done ? "bg-[#d8f3e1] text-[#135c32]" : i === now ? "bg-[#fdf0c8] text-[#7a4b05]" : "bg-[#3b362f] text-paper"}`}>{s.done ? <><TickIcon /><span className="sr-only">{tr("Done")}</span></> : i + 1}</span>
            <span className="flex min-w-0 flex-col items-start"><span className="text-base font-[650]">{s.title}</span><span className="text-sm text-[#e0dacd]">{s.note}</span>
              {s.mark && <button type="button" disabled={saving} aria-label={`${s.title}: ${s.done ? tr("Undo") : tr("Mark done")}`} onClick={() => onMark(s.mark!, !s.done)} className={small}>{s.done ? tr("Undo") : tr("Mark done")}</button>}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
