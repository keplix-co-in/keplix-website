"use client";
import { useState } from "react";
import { ARTICLES, TOPICS } from "@/components/help/articles";
import { whatsappHref } from "@/components/marketing/shared";

/** Public help page: search, topic filter, every answer as a row that opens. Same red and white look as the home page questions. */
const ALL = ARTICLES.filter((a) => !a.forMechanic);
const LINK = "inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4";
export function HelpCentre() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const s = q.trim().toLowerCase();
  const list = ALL.filter((a) => (!topic || a.topic === topic) && (!s || `${a.t} ${a.body} ${a.topic}`.toLowerCase().includes(s)));
  const wa = whatsappHref();
  return (
    <div className="mx-auto max-w-[1160px] px-4 py-8 sm:px-6 md:py-10">
      <h1 className="m-0 max-w-[18ch] font-heading text-[34px] font-bold leading-[1.08] tracking-[-0.03em] md:text-[52px]">How can we help your garage?</h1>
      <div className="mt-6 flex max-w-[760px] flex-col gap-3 sm:flex-row">
        <div className="flex flex-1 flex-col gap-1.5">
          <label htmlFor="help-search" className="text-[15px] font-semibold">Search help</label>
          <input id="help-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="PIN, dues or GST bill" className="box-border h-12 w-full rounded-lg border border-[#8a8386] bg-white px-3.5 text-[17px] text-[#1c1c1c]" />
        </div>
        <div className="flex flex-col gap-1.5 sm:w-[240px]">
          <label htmlFor="help-topic" className="text-[15px] font-semibold">Topic</label>
          <select id="help-topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="box-border h-12 w-full rounded-lg border border-[#8a8386] bg-white px-3 text-[17px] text-[#1c1c1c]">
            <option value="">All topics</option>
            {TOPICS.map((t) => <option key={t.title}>{t.title}</option>)}
          </select>
        </div>
      </div>
      <p role="status" className="sr-only">{s || topic ? `${list.length} ${list.length === 1 ? "answer" : "answers"} found` : ""}</p>
      <div className="mt-6 max-w-[860px]">
        {list.map((a) => (
          <details key={a.t} className="group border-b border-[#e5dfe0]">
            <summary className="cursor-pointer flex min-h-[60px] items-center justify-between gap-4 py-1.5 font-heading text-[20px] font-[650] leading-[1.3]">
              {a.t}
              <span className="inline-flex flex-none text-brand transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14" /></svg></span>
            </summary>
            <p className="m-0 max-w-[66ch] pb-5 pr-10 text-[17px] leading-[1.6]">{a.body}</p>
          </details>
        ))}
        {list.length === 0 && <p className="m-0 py-5 text-[17px] leading-[1.6]">No answer matches. Try another word or choose all topics.</p>}
      </div>
      <h2 className="m-0 mt-12 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.02em]">Cannot find it?</h2>
      <p className="m-0 mt-2 max-w-[66ch] text-[17px] leading-[1.6]">Write to us and say what you were trying to do.</p>
      <div className="mt-1 flex flex-wrap gap-x-6 text-[17px]">
        {wa && <a href={wa} target="_blank" rel="noreferrer" className={LINK}>Chat on WhatsApp</a>}
        <a href="mailto:support@keplix.co.in" className={LINK}>support@keplix.co.in</a>
      </div>
    </div>
  );
}
