"use client";
import Link from "next/link";
import type { ReactNode } from "react";

/** Pieces shared by the sections of the one-page Reports. */
export function Section({ id, title, note, children }: { id: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="flex scroll-mt-20 flex-col gap-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5"><h2 id={`${id}-h`} className="font-heading text-[23px] font-bold tracking-[-0.02em]!">{title}</h2>{note && <span className="text-[15px] text-muted">{note}</span>}</div>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(380px,100%),1fr))]">{children}</div>
    </section>
  );
}
export function Panel({ title, note, wide, action, children }: { title: string; note?: ReactNode; wide?: boolean; action?: ReactNode; children: ReactNode }) {
  return (
    <article className={`flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-card p-4 sm:p-5 ${wide ? "col-span-full" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 flex-col gap-[3px]"><h3 className="font-sans! text-[17px] font-[650] leading-[1.3] tracking-normal!">{title}</h3>{note && <p className="text-sm text-muted">{note}</p>}</div>{action}</div>
      {children}
    </article>
  );
}
const TONES = { amber: "bg-[#fdf0c8] text-[#7a4b05]", red: "bg-[#fde0dc] text-[#9b1c1c]", grey: "bg-[#efece5] text-[#4a443b]" } as const;
export const Tag = ({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) => <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${TONES[tone]}`}>{children}</span>;
export const MoreLink = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="inline-flex min-h-11 items-center rounded-[10px] border border-line-strong bg-card px-4 text-[15px] font-semibold hover:bg-sunken print:hidden">{children}</Link>;
export const Quiet = ({ children }: { children: ReactNode }) => <p className="text-[15px] text-muted">{children}</p>;
export const Line = ({ k, v, strong }: { k: ReactNode; v: ReactNode; strong?: boolean }) => <div className={`flex items-baseline justify-between gap-3 border-t border-line-soft py-2.5 text-[15px] ${strong ? "font-[650]" : ""}`}><span>{k}</span><span className="shrink-0 tabular-nums">{v}</span></div>;
