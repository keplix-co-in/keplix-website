"use client";
import { useT, useLang } from "@/lib/i18n";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { serverText } from "@/lib/serverText";
import { useCan, useMe } from "@/hooks/useMe";
import { shiftDay, todayIST } from "@/lib/dates";
import { closingNote, missedDay, takings } from "@/lib/hisab";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { CashBookSection } from "@/components/finance/CashBookSection";
import { CashAdjust } from "@/components/finance/CashAdjust";
import { Expenses } from "@/components/finance/Expenses";
import { Btn, FIELD_INPUT, FIELD_TEXTAREA, LField, NoAccess, Page, Section, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";

// Daily hisab: how much came in, how much should be in the drawer, count it, close the day.
// Who sees what: money.view or cash.close = the whole page; only cash.close (the owner) can close the day or add their own cash;
// expenses.view alone (the manager) = the expenses part. The server checks every one of these again.

const row = "flex justify-between gap-3 border-b border-[#f0ece4] py-2.5 text-[15px]";
const LOOK = "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#f3dfa0] py-2.5 text-[15px] first:border-t-0";
const lookBtn = "min-h-11 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-ink underline inline-flex items-center";

/** A part of the page that stays shut until it is needed. What is inside loads only when it is opened. */
function Fold({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3 text-left text-ink hover:border-line-strong">
        <span className="flex min-w-0 flex-col"><span className="text-[15px] font-[650]">{title}</span><span className="text-[13px] text-muted">{hint}</span></span>
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`flex-none ${open ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && children}
    </div>
  );
}

export default function Cash() {
  const tr = useT();
  const locale = useLang() === "hi" ? "hi-IN" : "en-IN";
  const can = useCan(); const qc = useQueryClient(); const { data: me } = useMe();
  const allowed = can(["cash.close", "money.view"]);
  const today = todayIST();
  const [date, setDate] = useState(today);
  const [counted, setCounted] = useState(""); const [note, setNote] = useState(""); const [bank, setBank] = useState("");
  const [sure, setSure] = useState(false);
  const day = useQuery({ queryKey: ["cash", "day", date], queryFn: () => api.cashDay(date), enabled: allowed });
  const waiting = useQuery({ queryKey: ["expense-requests"], queryFn: () => api.expenseRequests(), enabled: allowed && can("expenses.view") });
  const close = useMutation({
    mutationFn: (b: { countedPaise: number; note: string }) => api.closeCash({ date, countedPaise: b.countedPaise, ...(b.note ? { note: b.note } : {}) }),
    onSuccess: () => { setCounted(""); setNote(""); setBank(""); void qc.invalidateQueries({ queryKey: ["cash"] }); },
    onSettled: () => setSure(false),
  });
  // another day has another drawer: what was typed for the last one must not follow
  const pickDate = (d: string) => { if (d === date) return; setDate(d); setCounted(""); setNote(""); setBank(""); setSure(false); close.reset(); };
  const dayPicker = (
    <div className="flex items-center gap-2">
      <button type="button" className={btnClass("secondary")} aria-label={tr("Day before")} onClick={() => pickDate(shiftDay(date, -1))}>‹</button>
      <input type="date" aria-label={tr("Day")} max={today} value={date} onChange={(e) => e.target.value && e.target.value <= today && pickDate(e.target.value)} className="h-11 rounded-[10px] border border-line-strong bg-white px-3 text-[15px]" />
      <button type="button" className={btnClass("secondary")} aria-label={tr("Day after")} disabled={date >= today} onClick={() => pickDate(shiftDay(date, 1))}>›</button>
    </div>
  );
  // someone who only records expenses (the manager) gets that part alone: no drawer, takings or cash book, and no call for them
  if (!allowed && can("expenses.view")) return <Page><TitleBlock title={tr("Daily hisab")} subtitle={tr("Write down what the garage spent on this day.")}>{dayPicker}</TitleBlock><Expenses date={date} title={tr("Expenses")} /></Page>;
  if (!allowed) return <Page><NoAccess need={tr("Daily closing")} role={me?.role.name} person={me?.user.name} /></Page>;

  const d = day.data;
  const got = d ? takings(d) : null;
  const cp = rupeesToPaise(counted);
  const diff = d && cp !== null && counted.trim() !== "" ? cp - d.expectedPaise : null;
  const bankP = bank.trim() === "" ? null : rupeesToPaise(bank);
  const bankBad = bank.trim() !== "" && bankP === null;
  const upiGap = bankP !== null && got ? bankP - got.upiPaise : null;
  const needNote = diff !== null && diff !== 0 && !note.trim();
  const canClose = can("cash.close");
  const s = d?.summary;
  const missed = d ? missedDay(d) : null;
  const dayName = (x: string) => new Date(`${x}T00:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const sign = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${formatPaise(Math.abs(n))}`;
  const asks = waiting.data?.length ?? 0;
  const toLook = !!d && ((s?.pendingUtrCount ?? 0) > 0 || asks > 0 || (missed !== null && canClose));
  const blocked = counted.trim() === "" ? tr("Count the drawer first.") : cp === null ? tr("Type the cash as a number, like 1250 or 1250.50.") : needNote ? tr("Add a note to close.") : bankBad ? tr("Type the bank amount as a number, or leave it empty.") : null;
  const fullNote = got ? closingNote(note, { kepPaise: got.upiPaise, bankPaise: bankP }, (n) => (n < 0 ? tr("UPI in bank is {a} less", { a: formatPaise(-n) }) : tr("UPI in bank is {a} more", { a: formatPaise(n) }))) : note.trim();

  return (
    <Page>
      <TitleBlock title={tr("Daily hisab")} subtitle={d?.closing ? tr("{a}. This day is closed.", { a: dayName(date) }) : tr("{a}. Count the cash, then close the day.", { a: dayName(date) })}>{dayPicker}</TitleBlock>
      {day.isLoading && <Loading />}<ErrorNote error={day.error} />
      {d && (
        <>
          {got && s && (
            <div className={`${TILE_GRID} max-sm:!grid-cols-2 max-sm:[&_.font-heading]:!text-[18px] max-sm:[&_.font-heading]:break-words max-sm:[&>*]:min-w-0`}>
              <Tile label={tr("Money that came in")} value={formatPaise(got.totalPaise)} color="#15803d" href={can("bills.view") ? "/app/bills" : undefined} note={tr("Bills made: {a}", { a: formatPaise(s.billedPaise) })} />
              <Tile label={tr("Cash")} value={formatPaise(got.cashPaise)} note={tr("In the drawer")} />
              <Tile label={tr("UPI")} value={formatPaise(got.upiPaise)} note={tr("In the bank")} />
              {got.otherPaise > 0 && <Tile label={tr("Card or bank")} value={formatPaise(got.otherPaise)} note={tr("In the bank")} />}
              {s.udhaarAddedPaise > 0 && <Tile label={tr("Still to come from these bills")} value={formatPaise(s.udhaarAddedPaise)} color="#7a4b05" href={can("udhaar.view") ? "/app/udhaar" : undefined} note={tr("Added to dues")} />}
            </div>
          )}

          {toLook && (
            <section aria-labelledby="look" className="rounded-2xl bg-[#fdf0c8] px-5 py-3.5">
              <h2 id="look" className="m-0 font-sans text-[15px] font-[650] tracking-normal text-[#7a4b05]">{tr("Look at these first")}</h2>
              {(s?.pendingUtrCount ?? 0) > 0 && <div className={LOOK}><span>{tr("UPI payments to confirm: {n}. They are not counted yet.", { n: s!.pendingUtrCount })}</span>{can("bills.view") && <Link href="/app/bills" className={lookBtn}>{tr("Open bills")}</Link>}</div>}
              {asks > 0 && <div className={LOOK}><span>{tr("Expenses waiting for the owner’s OK: {n}", { n: asks })}</span><a href="#s3" className={lookBtn}>{tr("See them")}</a></div>}
              {missed && canClose && <div className={LOOK}><span>{tr("{a} was not closed.", { a: dayName(missed) })}</span><button type="button" className={lookBtn} onClick={() => pickDate(missed)}>{tr("Open that day")}</button></div>}
            </section>
          )}

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] lg:grid-rows-[auto_1fr]">
            <Section id="s1" title={tr("Cash in the drawer")}>
              <div className="flex flex-col">
                <div className={row}><span>{tr("Cash at the start of the day")}</span><Money paise={d.openingPaise} /></div>
                <div className={row}><span>{tr("Cash that came in")}</span><span className="tabular-nums text-ok-bright">+ {formatPaise(d.cashInPaise)}</span></div>
                <div className={row}><span>{tr("Cash paid out")}</span><span className="tabular-nums text-bad">− {formatPaise(d.cashOutPaise)}</span></div>
                {(d.depositPaise ?? 0) > 0 && <div className={row}><span>{tr("Sent to bank")}</span><span className="tabular-nums text-bad">− {formatPaise(d.depositPaise!)}</span></div>}
                {(d.adjustPaise ?? 0) !== 0 && <div className={row}><span>{tr("Your own entries (put in / took out)")}</span><span className="tabular-nums">{sign(d.adjustPaise!)}</span></div>}
                <div className="flex items-baseline justify-between gap-3 pt-3.5"><span className="font-bold">{tr("Should be in the drawer")}</span><span className="font-heading text-[28px] font-bold tabular-nums">{formatPaise(d.expectedPaise)}</span></div>
              </div>
              {(d.movements?.length ?? 0) > 0 && (
                <details className="text-[15px]">
                  <summary className="min-h-11 cursor-pointer content-center font-semibold">{tr("See every cash entry")} ({d.movements.length})</summary>
                  {d.movements.map((m, i) => <div key={`${m.type}-${m.id}-${i}`} className={row}><span className="min-w-0 break-words">{m.type === "expense" ? tr(m.label) : serverText(tr, m.label)}</span><span className={`tabular-nums ${m.amountPaise < 0 ? "text-bad" : ""}`}>{sign(m.amountPaise)}</span></div>)}
                </details>
              )}
            </Section>

            <section aria-labelledby="close-h" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(23,20,15,.05),0_12px_32px_-16px_rgba(23,20,15,.18)] lg:row-span-2">
              <h2 id="close-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{d.closing ? tr("Day closed") : tr("Count and close")}</h2>
              {d.closing ? (
                <div role="status" className="flex flex-col gap-1 text-[15px]">
                  <div className={row}><span>{tr("You counted")}</span><Money paise={d.closing.countedPaise} /></div>
                  <div className={row}><span>{tr("Difference")}</span><span className={`font-semibold tabular-nums ${d.closing.differencePaise === 0 ? "text-ok-bright" : "text-bad"}`}>{d.closing.differencePaise === 0 ? tr("Matches") : sign(d.closing.differencePaise)}</span></div>
                  {d.closing.note && <p className="m-0 pt-2 break-words">{d.closing.note}</p>}
                  {d.closing.closedByName && <p className="m-0 pt-1 text-[13px] text-muted">{tr("Closed by {a}", { a: d.closing.closedByName })}</p>}
                </div>
              ) : !canClose ? <p className="m-0 text-sm text-ink-2">{tr("Not closed yet.")}</p> : sure && cp !== null ? (
                <div role="group" aria-labelledby="sure-h" className="flex flex-col gap-3">
                  <h3 id="sure-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">{tr("Are you sure?")}</h3>
                  <p className="m-0 text-[15px]">{tr("You counted {a}. After closing, this count cannot be changed.", { a: formatPaise(cp) })}</p>
                  {diff !== 0 && diff !== null && <p className="m-0 text-[15px] font-semibold text-bad">{diff < 0 ? tr("Cash is short by {a}.", { a: formatPaise(-diff) }) : tr("Cash is over by {a}.", { a: formatPaise(diff) })}</p>}
                  {fullNote && <p className="m-0 rounded-xl bg-[#faf8f4] p-3 text-sm break-words">{fullNote}</p>}
                  <Btn autoFocus disabled={close.isPending || blocked !== null} onClick={() => close.mutate({ countedPaise: cp, note: fullNote })}>{close.isPending ? tr("Saving…") : tr("Yes, close the day")}</Btn>
                  <Btn kind="secondary" disabled={close.isPending} onClick={() => setSure(false)}>{tr("Go back")}</Btn>
                </div>
              ) : (
                <>
                  <LField id="counted" label={tr("Cash you counted (₹)")}><input id="counted" inputMode="decimal" autoComplete="off" placeholder="0" value={counted} onChange={(e) => setCounted(e.target.value)} className={`${FIELD_INPUT} !h-14 !text-2xl font-bold tabular-nums`} /></LField>
                  <div aria-live="polite" className="empty:hidden">
                    {diff !== null && <p className={`m-0 rounded-xl p-3 text-[15px] font-semibold ${diff === 0 ? "bg-[#d8f3e1] text-ok" : "bg-[#fde0dc] text-[#9b1c1c]"}`}>{diff === 0 ? tr("It matches. Well done.") : diff < 0 ? tr("Cash is short by {a}. Say why.", { a: formatPaise(-diff) }) : tr("Cash is over by {a}. Say why.", { a: formatPaise(diff) })}</p>}
                  </div>
                  {diff !== null && diff !== 0 && <LField id="why" label={tr("Why?")}><textarea id="why" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr("e.g. Gave ₹150 change, slip not written")} className={FIELD_TEXTAREA} /></LField>}
                  {got && got.upiPaise > 0 && (
                    <div className="flex flex-col gap-2 border-t border-line pt-4">
                      <LField id="bank" label={tr("UPI in your bank app (₹), if you want to check")}><input id="bank" inputMode="decimal" autoComplete="off" value={bank} onChange={(e) => setBank(e.target.value)} className={FIELD_INPUT} /></LField>
                      <p role="status" className={`m-0 text-sm ${upiGap === null ? "text-ink-2" : upiGap === 0 ? "font-semibold text-ok" : "font-semibold text-[#7a4b05]"}`}>{upiGap === null ? tr("KEPLIX has {a} by UPI.", { a: formatPaise(got.upiPaise) }) : upiGap === 0 ? tr("UPI matches the bank.") : tr("UPI differs from the bank by {a}. This is saved with the day.", { a: formatPaise(Math.abs(upiGap)) })}</p>
                    </div>
                  )}
                  <Btn disabled={blocked !== null} onClick={() => { close.reset(); setSure(true); }}>{tr("Close day")}</Btn>
                  {blocked && <span className="text-[13px] text-muted">{blocked}</span>}
                </>
              )}
              <ErrorNote error={close.error} />
            </section>

            <div className="flex min-w-0 flex-col gap-5">
              <Expenses key={date} date={date} title={tr("Expenses")} closed={!!d.closing} />
              {(canClose || (d.adjustments?.length ?? 0) > 0) && <Fold title={tr("Put cash in or took cash out")} hint={tr("Your own money, not a bill or an expense")}><CashAdjust date={date} day={d} /></Fold>}
            </div>
          </div>
        </>
      )}
      <Fold title={tr("Cash book")} hint={tr("All days of the month, and cash sent to the bank")}><CashBookSection onPick={(x) => { pickDate(x); window.scrollTo({ top: 0, behavior: "smooth" }); }} /></Fold>
    </Page>
  );
}
