"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { setLang, useLang, useT } from "@/lib/i18n";

/**
 * Shared frame for the pages a garage's customer opens from a WhatsApp or SMS link (no login): C-Estimate, C-Bill, C-Paid, C-Status,
 * C-Review, C-Book, C-BookDone, C-Udhaar. Phone first (390px). Added 2026-12-14 (Customer links p13).
 */
export const card = "flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4";
export const btnDark = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-ink px-4 text-[15px] font-semibold text-paper no-underline disabled:opacity-50";
export const btnAccent = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-accent px-4 text-[15px] font-semibold text-white no-underline disabled:opacity-50";
export const btnLine = "inline-flex min-h-12 w-full cursor-pointer items-center justify-center rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink no-underline";

/** Hindi or English for the customer. The choice stays on this phone, for every KEPLIX link. */
export function LangButton() {
  const hi = useLang() === "hi";
  return <button type="button" lang={hi ? "en" : "hi"} onClick={() => setLang(hi ? "en" : "hi")} className="min-h-11 flex-none cursor-pointer border-0 bg-transparent p-0 text-[13px] font-semibold text-night-text underline">{hi ? "View in English" : "हिंदी में देखें"}</button>;
}

export interface LinkGarage { name: string; city?: string | null; address?: string | null; phone?: string | null }

export function LinkFrame({ garage, children }: { garage?: LinkGarage | null; children: ReactNode }) {
  const tr = useT();
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[420px] flex-col bg-paper text-ink">
      <header className="flex items-center gap-3 bg-night px-5 py-4 text-night-text">
        <span className="grid size-[38px] flex-none place-items-center rounded-[10px] bg-accent font-heading text-lg font-bold text-white" aria-hidden>{(garage?.name ?? "K").charAt(0).toUpperCase()}</span>
        <div className="flex min-w-0 flex-1 flex-col"><span className="truncate font-heading text-lg font-bold">{garage?.name ?? "KEPLIX"}</span>{garage?.city && <span className="text-[13px] text-night-muted">{garage.city}</span>}</div>
        <LangButton />
      </header>
      <main className="flex flex-1 flex-col gap-3.5 p-4">{children}</main>
      <footer className="flex flex-col items-center gap-1 py-3.5 text-center text-xs text-muted">
        <Link href="/customer-privacy" className="underline">{tr("How the garage uses your details")}</Link>
        <span>{tr("Made with KEPLIX")}</span>
      </footer>
    </div>
  );
}

/** Link not valid / expired / loading states, in plain words. */
export function LinkState({ loading, error }: { loading?: boolean; error?: unknown }) {
  const tr = useT();
  if (loading) return <LinkFrame><div className={card} aria-live="polite" aria-busy="true"><span className="sr-only">{tr("Loading…")}</span><span className="gos-skel block h-5 w-[45%]" /><span className="gos-skel block h-[18px] w-[80%]" /><span className="gos-skel block h-3.5 w-[55%]" /></div></LinkFrame>;
  const msg = error instanceof Error && error.message ? error.message : "";
  return (
    <LinkFrame>
      <section role="alert" className={`${card} items-center text-center`}>
        <h1 className="m-0 font-heading text-xl font-bold">{tr("We could not open this link")}</h1>
        <p className="m-0 text-sm text-ink-2">{/expired|valid|not found/i.test(msg) || (error instanceof ApiError && error.status === 409 && msg) ? tr(msg) : tr("It may have expired. Please ask the garage to send it again.")}</p>
      </section>
    </LinkFrame>
  );
}

export const callHref = (phone?: string | null) => (phone ? `tel:${phone}` : undefined);
export const waHref = (phone?: string | null) => { const d = (phone ?? "").replace(/\D/g, ""); return d ? `https://wa.me/${d.length === 10 ? `91${d}` : d}` : undefined; };
export const mapsHref = (g?: LinkGarage | null) => (g?.address || g?.name ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([g?.name, g?.address ?? g?.city].filter(Boolean).join(", "))}` : undefined);
export const fmtDay = (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(iso).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...o });
export const fmtTimeIST = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }).toLowerCase();
