"use client";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { billBook, CODE_HINTS, COMPOSITION_LINE, docTitle, fileName, GST_RATES, GSTIN_SHAPE, LABOUR_SAC, label, newRow, rowProblem, showDate, sums, totalRows, whatsappUrl, type DocKind, type Draft, type Garage, type GstKind, type Row } from "@/lib/freeBill";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { saveExcel } from "@/lib/reportPrint";

const KEY = "kx-free-bill-garage";
const NO_GARAGE: Garage = { name: "", address: "", phone: "", gstin: "", gst: "none" };
const never = () => () => {};
const store = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v: string | null) => { try { if (v === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch { /* private window: it just is not remembered */ } } };
function readGarage(raw: string | null): Garage | null {
  try {
    const g = JSON.parse(raw ?? "null") as Partial<Garage> | null; if (!g || typeof g !== "object") return null;
    const s = (v: unknown) => (typeof v === "string" ? v : "");
    return { name: s(g.name), address: s(g.address), phone: s(g.phone), gstin: s(g.gstin), gst: g.gst === "regular" || g.gst === "composition" ? g.gst : "none" };
  } catch { return null; }
}

const box = "min-h-12 w-full rounded-lg border border-[#8a8285] bg-white px-3 py-2 text-[17px] text-ink aria-invalid:border-2 aria-invalid:border-brand";
const btn = "inline-flex min-h-12 items-center justify-center rounded-lg px-5 text-[17px] font-bold";
const white = `${btn} border-2 border-brand bg-white text-brand hover:bg-brand-soft`;
const h2 = "m-0 font-heading text-[23px] font-bold leading-tight";

function Field({ name, value, onChange, hint, bad, area, type = "text", max = 80, mode }: { name: string; value: string; onChange: (v: string) => void; hint?: string; bad?: boolean; area?: boolean; type?: string; max?: number; mode?: "numeric" | "decimal" | "tel" }) {
  const id = useId(); const p = { id, value, maxLength: max, className: box, "aria-invalid": bad || undefined, "aria-describedby": hint ? `${id}h` : undefined, onChange: (e: { target: { value: string } }) => onChange(e.target.value) };
  return <div className="flex min-w-0 flex-col gap-1"><label htmlFor={id} className="text-base font-semibold">{name}</label>{area ? <textarea rows={3} {...p} /> : <input type={type} inputMode={mode} {...p} />}{hint && <span id={`${id}h`} className={`text-[15px] ${bad ? "text-brand" : "text-ink-2"}`}>{hint}</span>}</div>;
}
function Choice<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const id = useId();
  return <fieldset className="m-0 border-0 p-0"><legend className="p-0 text-base font-semibold">{name}</legend><div className="mt-1 flex flex-wrap gap-2">{options.map(([v, text]) => <label key={v} className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border px-4 text-[17px] ${v === value ? "border-brand bg-brand-soft font-bold" : "border-[#8a8285] bg-white"}`}><input type="radio" name={id} checked={v === value} onChange={() => onChange(v)} className="size-4 accent-brand" />{text}</label>)}</div></fieldset>;
}

/** What is printed. `blank` prints the same paper with empty lines to fill by pen. */
function Sheet({ d, blank }: { d: Draft; blank: boolean }) {
  const L = (t: string) => label(t, d.both); const s = sums(d.rows, d.garage.gst); const g = d.garage; const title = docTitle(d.doc, g.gst);
  const reg = g.gst === "regular"; const codes = g.gst !== "none"; const v = (x: string) => (blank ? "" : x.trim()); const line = "border-b border-[#8a8285]";
  const fact = (k: string, x: string, always = true) => (always || blank || x.trim() ? <div className="flex min-w-0 gap-2 py-1"><dt className="shrink-0 font-semibold">{L(k)}:</dt><dd className={`m-0 min-w-0 flex-1 break-words ${v(x) ? "" : line}`}>{v(x)}</dd></div> : null);
  const lines = (n: number) => Array.from({ length: n }, (_, i) => <div key={i} className={`h-8 ${line}`} />);
  const td = "border border-[#8a8285] px-2 py-1.5 align-top"; const r = `${td} text-right tabular-nums`;
  return (
    <section aria-label={`Your ${title.toLowerCase()}`} className="bill-sheet border border-[#8a8285] bg-white p-4 text-[15px] leading-snug text-[#111] sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 border-b-2 border-[#111] pb-3">
        <div className="min-w-0"><p className="m-0 break-words font-heading text-[24px] font-bold leading-tight">{g.name.trim() || "Your garage name"}</p>{g.address.trim() && <p className="m-0 mt-1 whitespace-pre-line">{g.address.trim()}</p>}{g.phone.trim() && <p className="m-0">{L("Phone")}: {g.phone.trim()}</p>}{codes && <p className="m-0">GSTIN: {g.gstin.trim()}</p>}</div>
        <p className="m-0 font-heading text-[20px] font-bold">{L(title)}</p>
      </header>
      {d.doc === "bill" && g.gst === "composition" && <p className="m-0 mt-2 font-semibold">{COMPOSITION_LINE}</p>}
      <dl className="m-0 mt-3 grid gap-x-8 sm:grid-cols-2 print:grid-cols-2">
        {fact("No.", d.no)}{fact("Date", showDate(d.date))}{fact("Customer", d.customer)}{fact("Phone", d.phone)}{fact("Vehicle no.", d.vehicleNo)}{fact("Model", d.model)}{fact("KM reading", d.km)}{fact("Address", d.address, false)}{d.doc !== "job" && reg && fact("Customer GSTIN", d.customerGstin, false)}{d.doc === "job" && fact("Ready by", d.promised)}
      </dl>
      {d.doc === "job" ? (
        <div className="mt-4 grid gap-4">
          <div><p className="m-0 font-semibold">{L("Work to do")}</p>{v(d.work) ? <ol className="m-0 mt-1 list-decimal pl-6">{v(d.work).split("\n").filter((x) => x.trim()).map((x, i) => <li key={i} className="py-0.5">{x.trim()}</li>)}</ol> : lines(blank ? 9 : 3)}</div>
          <div><p className="m-0 font-semibold">{L("Things left in the vehicle")}</p>{v(d.items) ? <p className="m-0 mt-1 whitespace-pre-line">{v(d.items)}</p> : lines(2)}</div>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto print:overflow-visible">
          <table className="w-full border-collapse"><thead><tr className="bg-[#f3f0f0] text-left"><th className={td}>{L("Item")}</th>{codes && <th className={td}>HSN/SAC</th>}<th className={r}>{L("Qty")}</th><th className={r}>{L("Rate")}</th>{reg && <th className={r}>GST</th>}<th className={r}>{L("Amount")}</th></tr></thead>
            <tbody>{blank || !s.lines.length ? Array.from({ length: blank ? 12 : 3 }, (_, i) => <tr key={i}>{Array.from({ length: 4 + Number(codes) + Number(reg) }, (_, c) => <td key={c} className={`${td} h-8`} />)}</tr>) : s.lines.map((l, i) => <tr key={i}><td className={`${td} break-words`}>{l.row.name.trim()}</td>{codes && <td className={td}>{l.row.code.trim()}</td>}<td className={r}>{l.row.qty.trim()}</td><td className={r}>{formatPaise(rupeesToPaise(l.row.rate))}</td>{reg && <td className={r}>{l.row.gst}%</td>}<td className={r}>{formatPaise(l.amount)}</td></tr>)}</tbody></table>
          <table className="ml-auto mt-3 border-collapse"><tbody>{(blank ? [...(reg ? ["Total before GST", "CGST", "SGST"] : []), "Total"].map((k): [string, null] => [k, null]) : totalRows(s)).map(([k, x]) => <tr key={k} className={k === "Total" ? "text-[18px] font-bold" : ""}><th scope="row" className="py-1 pr-6 text-left font-[inherit]">{L(k)}</th><td className={`min-w-28 py-1 text-right tabular-nums ${x === null ? line : ""}`}>{x === null ? "" : formatPaise(x)}</td></tr>)}</tbody></table>
        </div>
      )}
      {v(d.note) && <p className="m-0 mt-4 whitespace-pre-line"><b>{L("Note")}:</b> {v(d.note)}</p>}
      {d.doc === "estimate" && <p className="m-0 mt-4">This is an estimate, not a bill. The final amount can change if more work is found; we will ask you first.</p>}
      {d.doc === "bill" && reg && <p className="m-0 mt-4">Tax payable on reverse charge: No</p>}
      <div className="mt-12 flex justify-between gap-4 sm:gap-8"><p className="m-0 min-w-28 border-t border-[#111] pt-1">{L("Customer's signature")}</p><p className="m-0 min-w-28 border-t border-[#111] pt-1 text-right">{L("For the garage")}</p></div>
      <p className="m-0 mt-6 text-center text-[13px] text-[#555]">Made free at keplix.co.in</p>
    </section>
  );
}

// Only the paper is printed: the site's header, footer, form and guide text stay on the screen.
const PRINT = "@page{size:A4;margin:12mm}@media print{.kx-frame .kx-site,main:has(.bill-sheet)>:not(:has(.bill-sheet)),.bill-off{display:none!important}main:has(.bill-sheet){max-width:none;padding:0}.bill-sheet{border:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.bill-sheet tr{break-inside:avoid}}";

/** The page title becomes the PDF's file name. Phones return from print() at once, so things are put back only when printing is over. */
function printAs(name: string, done: () => void) {
  const old = document.title; document.title = name;
  window.addEventListener("afterprint", () => { document.title = old; done(); }, { once: true });
  setTimeout(() => window.print(), 50);
}

export function BillMaker() {
  const today = useSyncExternalStore(never, () => new Date().toLocaleDateString("en-CA"), () => "");
  const saved = useSyncExternalStore(never, store.get, () => null);
  const [typedGarage, setTypedGarage] = useState<Garage | null>(null); const [typedDate, setDate] = useState<string | null>(null); const [typedKeep, setKeep] = useState<boolean | null>(null);
  const garage = typedGarage ?? readGarage(saved) ?? NO_GARAGE; const keep = typedKeep ?? saved !== null;
  const [f, setF] = useState<Omit<Draft, "garage" | "date">>({ doc: "bill", both: false, no: "", customer: "", phone: "", address: "", customerGstin: "", vehicleNo: "", model: "", km: "", rows: [newRow("part"), newRow("labour")], work: "", items: "", promised: "", note: "" });
  const [blank, setBlank] = useState(false); const [tried, setTried] = useState(false);
  const d: Draft = { ...f, garage, date: typedDate ?? today };
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setBlank(false); setF((o) => ({ ...o, [k]: v })); };
  const setG = (p: Partial<Garage>) => { const n = { ...garage, ...p }; setTypedGarage(n); if (keep) store.set(JSON.stringify(n)); };
  const row = (i: number, p: Partial<Row>) => set("rows", f.rows.map((r, k) => (k === i ? { ...r, ...p } : r)));

  const reg = garage.gst === "regular"; const isJob = f.doc === "job";
  const problems = [
    !garage.name.trim() && "Write your garage's name.",
    garage.gst !== "none" && !GSTIN_SHAPE.test(garage.gstin) && "Your GSTIN must be 15 letters and numbers.",
    reg && !isJob && f.customerGstin && !GSTIN_SHAPE.test(f.customerGstin) && "The customer's GSTIN must be 15 letters and numbers, or empty.",
    reg && !isJob && GSTIN_SHAPE.test(garage.gstin) && GSTIN_SHAPE.test(f.customerGstin) && garage.gstin.slice(0, 2) !== f.customerGstin.slice(0, 2) && "This customer's GSTIN is from another state. This maker only does same-state bills (CGST and SGST), so ask your CA how to bill it.",
    f.doc === "bill" && garage.gst !== "none" && !f.no.trim() && "Write a bill number.",
    isJob ? !f.work.trim() && "Write the work to do." : f.rows.some(rowProblem) ? "Fix the lines marked in red." : !sums(f.rows, garage.gst).lines.length && "Add at least one line with a price.",
  ].filter((x): x is string => typeof x === "string" && x !== "");
  const ready = (go: () => void) => () => { setTried(true); if (!problems.length) go(); };
  const print = (empty: boolean) => { setBlank(empty); printAs(empty ? `${docTitle(f.doc, garage.gst)}-blank` : fileName(d), () => setBlank(false)); };
  const Part = ({ children }: { children: ReactNode }) => <div className="grid gap-4 border-t border-line pt-6">{children}</div>;

  return (
    <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] print:block">
      <style>{PRINT}</style>
      <div className="bill-off grid gap-6">
        <Choice<DocKind> name="What do you want to make?" value={f.doc} onChange={(v) => set("doc", v)} options={[["bill", "Bill"], ["estimate", "Estimate"], ["job", "Job card"]]} />
        <Choice name="Words on the paper" value={f.both ? "both" : "en"} onChange={(v) => set("both", v === "both")} options={[["en", "English"], ["both", "English and Hindi"]]} />
        {Part({ children: <>
          <h2 className={h2}>Your garage</h2>
          <Field name="Garage name" value={garage.name} onChange={(v) => setG({ name: v })} bad={tried && !garage.name.trim()} />
          <Field name="Address" value={garage.address} onChange={(v) => setG({ address: v })} max={160} />
          <Field name="Phone" type="tel" mode="tel" max={20} value={garage.phone} onChange={(v) => setG({ phone: v })} />
          <Choice<GstKind> name="GST" value={garage.gst} onChange={(v) => setG({ gst: v })} options={[["none", "No GST number"], ["regular", "GST registered"], ["composition", "Composition scheme"]]} />
          {garage.gst !== "none" && <Field name="Your GSTIN" value={garage.gstin} max={15} onChange={(v) => setG({ gstin: v.toUpperCase().trim() })} hint="15 letters and numbers" bad={tried && !GSTIN_SHAPE.test(garage.gstin)} />}
          <label className="inline-flex min-h-11 items-center gap-3 text-[17px]"><input type="checkbox" className="size-5 accent-brand" checked={keep} onChange={(e) => { setKeep(e.target.checked); store.set(e.target.checked ? JSON.stringify(garage) : null); }} />Remember my garage on this phone</label>
        </> })}
        {Part({ children: <>
          <h2 className={h2}>Customer and vehicle</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name={isJob ? "Job card no." : f.doc === "bill" ? "Bill no." : "Estimate no."} value={f.no} max={16} onChange={(v) => set("no", v)} bad={tried && f.doc === "bill" && garage.gst !== "none" && !f.no.trim()} />
            <Field name="Date" type="date" value={d.date} onChange={(v) => { setBlank(false); setDate(v); }} />
            <Field name="Customer name" value={f.customer} onChange={(v) => set("customer", v)} />
            <Field name="Customer phone" type="tel" mode="tel" max={15} value={f.phone} onChange={(v) => set("phone", v)} />
            <Field name="Vehicle number" value={f.vehicleNo} max={14} onChange={(v) => set("vehicleNo", v.toUpperCase())} />
            <Field name="Car or bike model" value={f.model} onChange={(v) => set("model", v)} />
            <Field name="KM reading" mode="numeric" value={f.km} max={8} onChange={(v) => set("km", v)} />
            {!isJob && reg && <Field name="Customer GSTIN" value={f.customerGstin} max={15} onChange={(v) => set("customerGstin", v.toUpperCase().trim())} hint="Only if the customer is a business" />}
          </div>
          {!isJob && garage.gst !== "none" && <Field name="Customer address" value={f.address} max={160} onChange={(v) => set("address", v)} hint="Needed for a business customer, or a bill of ₹50,000 or more" />}
        </> })}
        {Part({ children: isJob ? <>
          <h2 className={h2}>The job</h2>
          <Field area name="Work to do" value={f.work} max={900} onChange={(v) => set("work", v)} hint="One job on each line" bad={tried && !f.work.trim()} />
          <Field area name="Things left in the vehicle" value={f.items} max={300} onChange={(v) => set("items", v)} hint="Spare wheel, toolkit, papers, helmet" />
          <Field name="Ready by" value={f.promised} onChange={(v) => set("promised", v)} hint="Day and time you told the customer" />
        </> : <>
          <h2 className={h2}>Parts and labour</h2>
          {reg && <p className="m-0 text-base">Write prices before GST. The tax is added below.</p>}
          <datalist id="kx-codes">{CODE_HINTS.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</datalist>
          {f.rows.map((r, i) => { const bad = rowProblem(r); return (
            <fieldset key={i} className="m-0 min-w-0 rounded-lg border border-line-strong p-4">
              <legend className="px-1 text-base font-semibold">Line {i + 1}</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="col-span-2 sm:col-span-4"><Field name={r.kind === "part" ? "Part" : "Labour"} value={r.name} onChange={(v) => row(i, { name: v })} hint={r.kind === "part" ? "Brake pads, engine oil" : "General service, brake work"} /></div>
                <label className="flex flex-col gap-1 text-base font-semibold">Type<select className={`${box} font-normal`} value={r.kind} onChange={(e) => { const kind = e.target.value as Row["kind"]; row(i, { kind, code: kind === "labour" ? LABOUR_SAC : r.code === LABOUR_SAC ? "" : r.code }); }}><option value="part">Part</option><option value="labour">Labour</option></select></label>
                <Field name="Quantity" mode="decimal" max={8} value={r.qty} onChange={(v) => row(i, { qty: v })} />
                <Field name="Price of one" mode="decimal" max={14} value={r.rate} onChange={(v) => row(i, { rate: v })} />
                {reg && <label className="flex flex-col gap-1 text-base font-semibold">GST<select className={`${box} font-normal`} value={r.gst} onChange={(e) => row(i, { gst: e.target.value })}>{GST_RATES.map((g) => <option key={g} value={g}>{g}%</option>)}</select></label>}
                {garage.gst !== "none" && <label className="flex flex-col gap-1 text-base font-semibold">HSN or SAC<input list="kx-codes" inputMode="numeric" maxLength={8} className={`${box} font-normal`} value={r.code} onChange={(e) => row(i, { code: e.target.value })} /></label>}
              </div>
              {bad && (tried || (r.rate.trim() && r.name.trim())) && <p role="alert" className="m-0 mt-2 text-base font-semibold text-brand">{bad}</p>}
              {f.rows.length > 1 && <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => set("rows", f.rows.filter((_, k) => k !== i))} className="mt-2 min-h-11 text-base text-brand underline underline-offset-4">Remove</button>}
            </fieldset>); })}
          <div className="flex flex-wrap gap-3"><button type="button" disabled={f.rows.length >= 40} className={white} onClick={() => set("rows", [...f.rows, newRow("part")])}>Add a part</button><button type="button" disabled={f.rows.length >= 40} className={white} onClick={() => set("rows", [...f.rows, newRow("labour")])}>Add labour</button></div>
        </>} )}
        <Field area name="Note" value={f.note} max={300} onChange={(v) => set("note", v)} hint="Next service date, warranty on a part" />
      </div>
      <div className="grid gap-4 lg:sticky lg:top-6 print:static print:block">
        <Sheet d={d} blank={blank} />
        <div className="bill-off grid gap-3">
          {tried && problems.length > 0 && <ul role="alert" className="m-0 list-disc bg-brand-soft py-3 pl-9 pr-4 text-[17px]">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={ready(() => print(false))} className={`${btn} bg-brand text-white hover:bg-brand-dark`}>Print or save PDF</button>
            <button type="button" onClick={ready(() => { window.open(whatsappUrl(d), "_blank", "noopener"); })} className={white}>Send on WhatsApp</button>
            {!isJob && <button type="button" onClick={ready(() => saveExcel(billBook(d)))} className={white}>Save as Excel</button>}
            <button type="button" onClick={() => print(true)} className={white}>Print it empty</button>
          </div>
          <p className="m-0 text-base text-ink-2">What you type stays on your phone. We do not get it or keep it.</p>
        </div>
      </div>
    </div>
  );
}
