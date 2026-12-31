"use client";
import { useT } from "@/lib/i18n";
import { use } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { publicCrm } from "@/lib/groupE";
import { Plate } from "@/components/work";
import { btnAccent, btnLine, callHref, card, fmtDay, fmtTimeIST, LinkFrame, LinkState, mapsHref, waHref } from "@/components/customer/LinkFrame";

/** The heading says what is really happening: "being worked on" was shown even before the customer had agreed to anything. */
function headline(tr: ReturnType<typeof useT>, status: string, name: string): string {
  if (status === "delivered") return tr("Your {a} was delivered", { a: name });
  if (status === "ready") return tr("Your {a} is ready", { a: name });
  if (status === "cancelled") return tr("The job on your {a} was cancelled", { a: name });
  if (status === "estimate_sent") return tr("The estimate for your {a} was sent to you", { a: name });
  if (status === "approved") return tr("Work on your {a} starts soon", { a: name });
  if (status === "in_progress" || status === "qc") return tr("Your {a} is being worked on", { a: name });
  return tr("We have your {a}", { a: name });
}

/** C-Status: job status in six steps with times. No login. Refreshes every minute. */
export default function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const tr = useT();
  const q = useQuery({ queryKey: ["status", token], queryFn: () => publicCrm.status(token), retry: false, refetchInterval: 60_000 });
  if (q.isLoading) return <LinkState loading />;
  const d = q.data;
  if (!d) return <LinkState error={q.error} />;
  const name = [d.vehicle.make, d.vehicle.model].filter(Boolean).join(" ") || tr("car");
  const ready = d.job.status === "ready" || d.job.status === "delivered";
  const cancelled = d.job.status === "cancelled";
  const steps = d.steps as { label: string; state: string; time: string | null }[];
  const stamp = (s: { state: string; time: string | null }, i: number) => (s.time ? `${fmtDay(s.time)}, ${fmtTimeIST(s.time)}` : s.state === "next" && steps[i]!.label === "Ready" && d.job.promisedAt ? tr("Expected {a}", { a: fmtTimeIST(d.job.promisedAt) }) : "");
  return (
    <LinkFrame garage={d.garage}>
      <header className="flex flex-col gap-1.5"><h1 className="m-0 font-heading text-[22px] font-bold">{headline(tr, d.job.status, name)}</h1><div className="flex flex-wrap items-center gap-2"><Plate plate={d.vehicle.plate} size="sm" /><span className="text-sm text-ink-2">J-{d.job.number} · {d.customer}</span></div></header>
      {d.job.promisedAt && !ready && !cancelled && <div className="rounded-xl bg-[#fdf0c8] p-3 text-sm font-semibold text-[#7a4b05]">{tr("Expected ready {a} by {b}", { a: fmtDay(d.job.promisedAt), b: fmtTimeIST(d.job.promisedAt) })}</div>}
      {/* the one link does it all: the estimate waiting for an answer, then the bill */}
      {d.estimateToken && !cancelled && <Link href={`/e/${d.estimateToken}`} className={btnAccent}>{tr("See and approve the estimate")}</Link>}
      {d.bill && !cancelled && <a href={d.bill.url} className={d.bill.due ? btnAccent : btnLine}>{d.bill.due ? tr("See and pay the bill") : tr("See the bill")}</a>}
      {!cancelled && <section aria-label={tr("Job steps")} className={`${card} gap-0`}>
        {steps.map((s, i, a) => (
          <div key={s.label} className="flex gap-3"><div className="flex flex-col items-center"><span className={`mt-0.5 size-4 flex-none rounded-full border-2 ${s.state === "done" ? "border-[#135c32] bg-[#135c32]" : s.state === "now" ? "border-accent bg-accent ring-4 ring-[#fde0cc]" : "border-line-strong bg-white"}`} />{i < a.length - 1 && <span className={`w-0.5 flex-1 ${s.state === "done" ? "bg-[#135c32]" : "bg-line"}`} />}</div><div className="flex flex-col pb-4"><span className={`text-[15px] ${s.state === "next" ? "text-muted" : s.state === "now" ? "font-bold" : "font-medium"}`}>{tr(s.label)}</span><span className="text-[13px] text-muted">{s.state === "now" && !stamp(s, i) ? tr("Now") : stamp(s, i)}</span></div></div>
        ))}
      </section>}
      {d.mechanic && !cancelled && <span className="text-sm text-ink-2">{tr("Mechanic: {a}", { a: d.mechanic })}</span>}
      <section className={card}>
        <span className="text-sm">{d.garage.address ?? d.garage.city}</span>
        <div className="flex gap-2">
          {mapsHref(d.garage) && <a href={mapsHref(d.garage)} className={btnLine}>{tr("Map")}</a>}
          {callHref(d.garage.phone) && <a href={callHref(d.garage.phone)} className={btnLine}>{tr("Call")}</a>}
          {waHref(d.garage.phone) && <a href={waHref(d.garage.phone)} className={btnLine}>{tr("WhatsApp")}</a>}
        </div>
      </section>
    </LinkFrame>
  );
}
