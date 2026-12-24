"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Expense, type PaidFrom } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { fmtDate, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading, Money } from "@/components/ui";
import { Btn, FIELD_INPUT, Section } from "@/components/work";

const FROM: [PaidFrom, string][] = [["cash", tk("Cash drawer")], ["upi", tk("UPI")], ["bank", tk("Bank")], ["owner", tk("Owner’s own pocket")]];
const NEW = "__new";
const label = "text-[13px] font-semibold text-ink-2";
const row = "flex flex-wrap items-center justify-between gap-3 border-b border-[#f0ece4] py-2 text-[15px]";

/** One day's expenses: list, add, delete (same day only) and the ones waiting for the owner. Every rule here is also checked on
    the server: expenses.view to read, expenses.create to add or delete, roles.manage (the owner) to approve. */
export function Expenses({ date, title, closed = false }: { date: string; title: string; closed?: boolean }) {
  const tr = useT(); const can = useCan(); const qc = useQueryClient();
  const view = can("expenses.view"); const create = can("expenses.create"); const decide = can("roles.manage");
  const list = useQuery({ queryKey: ["expenses", date, date], queryFn: () => api.expenses({ from: date, to: date }), enabled: view });
  const cats = useQuery({ queryKey: ["expense-categories"], queryFn: () => api.expenseCategories(), enabled: view });
  const waiting = useQuery({ queryKey: ["expense-requests"], queryFn: () => api.expenseRequests(), enabled: view });
  const [cat, setCat] = useState(""); const [newCat, setNewCat] = useState(""); const [amt, setAmt] = useState("");
  const [from, setFrom] = useState<PaidFrom>("cash"); const [to, setTo] = useState(""); const [note, setNote] = useState("");
  const [done, setDone] = useState(""); const [asking, setAsking] = useState<string | null>(null);
  const paise = rupeesToPaise(amt);
  const refresh = () => { for (const k of ["expenses", "expense-requests", "cash", "daybook"]) void qc.invalidateQueries({ queryKey: [k] }); };
  const add = useMutation({
    mutationFn: async () => {
      const amountPaise = paise ?? 0; let categoryId = cat;
      if (cat === NEW) {
        categoryId = (await api.createExpenseCategory(newCat.trim())).id;
        // keep the new category chosen, so a retry after a failed save does not try to make it twice
        await qc.invalidateQueries({ queryKey: ["expense-categories"] });
        setCat(categoryId); setNewCat("");
      }
      const r = await api.createExpense({ categoryId, amountPaise, paidFrom: from, date, ...(to.trim() ? { paidTo: to.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}) });
      return { waits: !!r.pendingApproval, amountPaise };
    },
    onMutate: () => setDone(""),
    onSuccess: (r) => {
      const a = formatPaise(r.amountPaise);
      setDone(r.waits ? tr("{a} is sent to the owner. It counts as an expense only after the owner approves it.", { a }) : tr("Saved {a} on {b}.", { a, b: fmtDate(date) }));
      setAmt(""); setTo(""); setNote(""); refresh();
    },
  });
  const del = useMutation({ mutationFn: (id: string) => api.deleteExpense(id), onMutate: () => setDone(""), onSuccess: () => { setAsking(null); refresh(); } });
  const answer = useMutation({ mutationFn: (v: { id: string; approve: boolean }) => api.decideExpenseRequest(v.id, v.approve), onSettled: refresh });
  if (!view) return null;

  const catName = (id: string) => { const n = cats.data?.find((c) => c.id === id)?.name; return n ? tr(n) : "—"; };
  const fromName = (f: PaidFrom) => tr(FROM.find((x) => x[0] === f)?.[1] ?? f);
  const detail = (x: { paidFrom: PaidFrom; paidTo?: string | null; note?: string | null }) => [x.paidTo, x.note, fromName(x.paidFrom)].filter(Boolean).join(" · ");
  const canDelete = (x: Expense) => create && !closed && x.date.slice(0, 10) === todayIST();
  const cashClosed = closed && from === "cash";
  const ready = cat !== "" && (cat !== NEW || newCat.trim() !== "") && paise !== null && paise > 0 && !cashClosed;
  const limit = list.data?.approvalLimitPaise;
  const needsOwner = !decide && !can("cash.close") && limit !== undefined && paise !== null && paise > limit;

  return (
    <Section id="s3" title={title} className="p-5">
      {list.isLoading && <Loading />}<ErrorNote error={list.error} />
      {list.data && (
        <div className="flex flex-col">
          {list.data.expenses.map((x) => (
            <div key={x.id} className={row}>
              <span className="flex min-w-0 flex-1 flex-col"><span className="font-semibold">{x.category ? tr(x.category.name) : catName(x.categoryId)}</span><span className="text-[13px] break-words text-muted">{detail(x)}</span></span>
              <Money paise={x.amountPaise} />
              {canDelete(x) && (asking === x.id ? (
                <span className="flex items-center gap-2"><Btn kind="danger" disabled={del.isPending} onClick={() => del.mutate(x.id)}>{tr("Yes, delete")}</Btn><Btn kind="small" onClick={() => setAsking(null)}>{tr("Keep")}</Btn></span>
              ) : <Btn kind="small" aria-label={tr("Delete {a}", { a: `${x.category ? tr(x.category.name) : catName(x.categoryId)} ${formatPaise(x.amountPaise)}` })} onClick={() => setAsking(x.id)}>{tr("Delete")}</Btn>)}
            </div>
          ))}
          {list.data.expenses.length === 0 && <p className="m-0 text-sm text-ink-2">{tr("No expenses on this day.")}</p>}
          <div className="flex justify-between pt-2 font-bold"><span>{tr("Total expenses")}</span><Money paise={list.data.totalPaise} /></div>
        </div>
      )}
      <ErrorNote error={del.error} />

      {(waiting.data?.length ?? 0) > 0 && (
        <div className="flex flex-col rounded-xl bg-[#fdf0c8] px-3.5 py-2.5">
          <h3 className="m-0 font-sans text-[15px] font-[650] tracking-normal text-[#7a4b05]">{decide ? tr("Waiting for your OK") : tr("Waiting for the owner’s OK")}</h3>
          {waiting.data!.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-[15px]">
              <span className="flex min-w-0 flex-1 flex-col"><span className="font-semibold">{catName(r.categoryId)}</span><span className="text-[13px] break-words text-ink-2">{[r.by, fmtDate(r.date ?? r.at), detail(r)].filter(Boolean).join(" · ")}</span></span>
              <Money paise={r.amountPaise} />
              {decide && <span className="flex gap-2"><Btn disabled={answer.isPending} onClick={() => answer.mutate({ id: r.id, approve: true })}>{tr("Approve")}</Btn><Btn kind="secondary" disabled={answer.isPending} onClick={() => answer.mutate({ id: r.id, approve: false })}>{tr("Reject")}</Btn></span>}
            </div>
          ))}
        </div>
      )}
      <ErrorNote error={answer.error} />

      {create && (
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (ready && !add.isPending) add.mutate(); }}>
          <h3 className="m-0 font-sans text-[15px] font-[650] tracking-normal">{tr("Add an expense")}</h3>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] items-end gap-3">
            <div className="flex flex-col gap-1"><label htmlFor="exp-cat" className={label}>{tr("What for")}</label>
              <select id="exp-cat" value={cat} onChange={(e) => setCat(e.target.value)} className={FIELD_INPUT}>
                <option value="">{tr("Choose")}</option>
                {(cats.data ?? []).filter((c) => c.active !== false).map((c) => <option key={c.id} value={c.id}>{tr(c.name)}</option>)}
                <option value={NEW}>{tr("Something new…")}</option>
              </select></div>
            {cat === NEW && <div className="flex flex-col gap-1"><label htmlFor="exp-new" className={label}>{tr("Name of the new type")}</label><input id="exp-new" maxLength={60} value={newCat} onChange={(e) => setNewCat(e.target.value)} className={FIELD_INPUT} /></div>}
            <div className="flex flex-col gap-1"><label htmlFor="exp-amt" className={label}>{tr("Amount (₹)")}</label><input id="exp-amt" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} className={FIELD_INPUT} /></div>
            <div className="flex flex-col gap-1"><label htmlFor="exp-from" className={label}>{tr("Paid from")}</label>
              <select id="exp-from" value={from} onChange={(e) => setFrom(e.target.value as PaidFrom)} className={FIELD_INPUT}>{FROM.map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}</select></div>
            <div className="flex flex-col gap-1"><label htmlFor="exp-to" className={label}>{tr("Paid to (optional)")}</label><input id="exp-to" maxLength={100} value={to} onChange={(e) => setTo(e.target.value)} className={FIELD_INPUT} /></div>
            <div className="flex flex-col gap-1"><label htmlFor="exp-note" className={label}>{tr("Note (optional)")}</label><input id="exp-note" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} className={FIELD_INPUT} /></div>
          </div>
          {cashClosed && <p className="m-0 text-[13px] text-ink-2">{tr("This day’s cash is closed. Choose UPI or bank, or pick another day.")}</p>}
          {needsOwner && <p className="m-0 text-[13px] text-ink-2">{tr("Above {a} the owner has to approve it first.", { a: formatPaise(limit!) })}</p>}
          <div><Btn type="submit" disabled={!ready || add.isPending}>{add.isPending ? tr("Saving…") : tr("Add expense")}</Btn></div>
          <ErrorNote error={add.error ?? cats.error} />
        </form>
      )}
      {done && <p role="status" className="m-0 rounded-xl bg-[#d8f3e1] p-3 text-sm">{done}</p>}
    </Section>
  );
}
