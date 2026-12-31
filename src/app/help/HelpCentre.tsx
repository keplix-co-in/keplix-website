"use client";
import Link from "next/link";
import { useState } from "react";
import { phoneNumber, whatsappHref } from "@/components/marketing/shared";
import { PRIVACY_EMAIL, SUPPORT_EMAIL } from "@/lib/site";
import { HELP, NEEDS, type Answer, type Need } from "./answers";

/** Public help page: find an answer, or say what you need and get the right way to reach us with the message ready.
 *  WhatsApp and phone show only when the owner has set a number, so nothing here is invented. */
const H2 = "m-0 font-heading text-[28px] font-bold leading-[1.1] tracking-[-0.02em] md:text-[40px]";
const LINE = "border-[#e5dfe0]";
const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1c1c1c]";
const has = (a: Answer, topic: string, words: string[]) => { const t = [topic, a.q, a.a, ...(a.steps ?? []), a.after ?? ""].join(" ").toLowerCase(); return words.every((w) => t.includes(w)); };

function Row({ a }: { a: Answer }) {
  return (
    <details className={`group border-b last:border-b-0 ${LINE}`}>
      <summary className={`flex min-h-[60px] cursor-pointer items-center justify-between gap-4 py-2 font-heading text-[19px] font-[650] leading-[1.3] ${FOCUS}`}>
        {a.q}
        <span className="inline-flex flex-none text-brand transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg></span>
      </summary>
      <div className="max-w-[66ch] pb-5 pr-4 text-[17px] leading-[1.6] md:pr-10">
        <p className="m-0">{a.a}</p>
        {a.steps && <ol className="m-0 mt-2.5 list-decimal space-y-1.5 pl-6 marker:font-bold marker:text-brand">{a.steps.map((s) => <li key={s} className="pl-1">{s}</li>)}</ol>}
        {a.after && <p className="m-0 mt-2.5">{a.after}</p>}
      </div>
    </details>
  );
}

function Answers({ words }: { words: string[] }) {
  const topics = HELP.map((t) => ({ ...t, answers: t.answers.filter((a) => has(a, t.title, words)) })).filter((t) => t.answers.length);
  const n = topics.reduce((s, t) => s + t.answers.length, 0);
  return (
    <section aria-label="Answers" className="mt-10 md:mt-16">
      <p role="status" className={words.length ? "m-0 text-[17px] font-semibold" : "sr-only"}>{words.length ? `${n} ${n === 1 ? "answer" : "answers"} found` : ""}</p>
      {words.length > 0 && n === 0 && <p className="m-0 mt-1 text-[17px] leading-[1.6]">Try one simple word, like bill or PIN, or ask us below.</p>}
      {topics.map((t) => (
        <div key={t.id} id={t.id} className={`grid scroll-mt-4 gap-x-12 border-t ${LINE} py-7 first-of-type:border-t-0 md:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] md:py-9`}>
          <h2 className="m-0 mb-1 font-heading text-[24px] font-bold leading-[1.15] tracking-[-0.015em] md:pt-3.5 md:text-[28px]">{t.title}</h2>
          <div>{t.answers.map((a) => <Row key={a.q} a={a} />)}</div>
        </div>
      ))}
    </section>
  );
}

const BTN = "flex min-h-14 items-center gap-3 rounded-lg px-4 py-2 text-[17px] font-semibold leading-[1.25] no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";
const glyph = (d: string) => <svg aria-hidden className="flex-none" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;

function Reach({ need }: { need: Need }) {
  const email = need.to === "privacy" ? PRIVACY_EMAIL : SUPPORT_EMAIL;
  // privacy requests stay on email, so there is a written record
  const wa = need.to ? null : whatsappHref(need.message);
  const phone = need.to ? null : phoneNumber();
  return (
    <div className="rounded-xl bg-[#c8102e] p-5 text-white md:p-8">
      <h3 className="m-0 font-heading text-[24px] font-bold leading-[1.15] tracking-[-0.015em] md:text-[30px]">{need.title}</h3>
      <p className="m-0 mt-4 text-[17px] font-semibold">{need.to === "garage" ? "The garage can tell you about" : "Please tell us"}</p>
      <ul className="m-0 mt-1.5 list-disc space-y-1 pl-5 text-[17px] leading-[1.5]">{need.tell.map((t) => <li key={t}>{t}</li>)}</ul>
      {need.note && <p className="m-0 mt-4 text-[17px] leading-[1.5]">{need.note}</p>}
      {need.to !== "garage" && (
        <>
          <div className="mt-6 grid gap-3">
            {wa && <a href={wa} target="_blank" rel="noreferrer" className={`${BTN} bg-[#075e54] text-white`}>{glyph("M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z")}Chat on WhatsApp</a>}
            {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={`${BTN} bg-white text-[#9d0c24]`}>{glyph("M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z")}Call {phone}</a>}
            <a href={`mailto:${email}?subject=${encodeURIComponent(need.subject)}&body=${encodeURIComponent(need.message)}`} className={`${BTN} bg-white text-[#9d0c24]`}>{glyph("M3 6h18v12H3zM3 7l9 7 9-7")}<span className="min-w-0 [overflow-wrap:anywhere]">Email {email}</span></a>
          </div>
          <p className="m-0 mt-4 text-[17px] leading-[1.5]">The message opens ready to fill in. Never send us your password, PIN or OTP. We do not need them.</p>
        </>
      )}
      {need.id === "signin" && <p className="m-0 mt-2 text-[17px]"><Link href="/forgot-password" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4">Owner: reset your password</Link></p>}
    </div>
  );
}

function Talk({ need, pick }: { need: Need; pick: (id: string) => void }) {
  return (
    <section id="talk" aria-labelledby="talk-h" className="mt-10 scroll-mt-4 md:mt-14">
      <h2 id="talk-h" className={H2}>Talk to us</h2>
      <div className="mt-5 grid items-start gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
        <fieldset className="m-0 min-w-0 border-0 p-0">
          <legend className="mb-2 p-0 text-[17px] font-semibold">What do you need?</legend>
          <div className={`border-t ${LINE}`}>
            {NEEDS.map((n) => (
              <label key={n.id} className={`flex min-h-[52px] cursor-pointer items-center gap-3 border-b ${LINE} py-1.5 text-[18px] leading-[1.3] has-checked:font-bold has-checked:text-brand md:min-h-[60px]`}>
                <input type="radio" name="need" checked={need.id === n.id} onChange={() => pick(n.id)} className="size-5 flex-none accent-[#c8102e]" />
                {n.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Reach need={need} />
      </div>
    </section>
  );
}

export function HelpCentre() {
  const [q, setQ] = useState("");
  const [id, setId] = useState(NEEDS[0].id);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const talk = <Talk key="talk" need={NEEDS.find((n) => n.id === id)!} pick={setId} />;
  const answers = <Answers key="answers" words={words} />;
  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 text-[#1c1c1c] sm:px-6 md:px-8 md:py-14">
      <h1 className="m-0 max-w-[18ch] font-heading text-[36px] font-bold leading-[1.05] tracking-[-0.03em] md:text-[60px]">How can we help your garage?</h1>
      <div className="mt-6 max-w-[760px]">
        <label htmlFor="help-search" className="text-[17px] font-semibold">Search help</label>
        <input id="help-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="PIN, dues or GST bill" className={`mt-1.5 box-border h-14 w-full rounded-lg border-2 border-[#1c1c1c] bg-white px-4 text-[18px] placeholder:text-[#6b6467] ${FOCUS}`} />
      </div>
      {!words.length && (
        <nav aria-label="Help topics" className="mt-4 flex flex-wrap gap-x-6">
          {[["talk", "Talk to us"], ...HELP.map((t) => [t.id, t.title])].map(([h, name]) => <a key={h} href={`#${h}`} className="inline-flex min-h-11 items-center text-[17px] font-semibold text-brand underline underline-offset-4">{name}</a>)}
        </nav>
      )}
      {/* while searching, the answers come first */}
      {words.length ? [answers, talk] : [talk, answers]}
    </div>
  );
}
