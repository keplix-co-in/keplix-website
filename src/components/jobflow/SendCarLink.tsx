"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { english, useT } from "@/lib/i18n";
import { apiC } from "@/lib/groupE";
import { waLink } from "@/lib/steps";
import { formatPlate } from "@/lib/plate";
import { ErrorNote } from "@/components/ui";
import { Btn } from "@/components/work";
import { Ico, ICON } from "@/components/steps";

/** The words that go with the link. Always English (owner's choice); the page itself has a Hindi button. */
export function carLinkText({ status, hasBill, plate, garage, url }: { status: string; hasBill: boolean; plate?: string | null; garage?: string | null; url: string }) {
  const v = { a: formatPlate(plate), b: garage ?? "", c: url };
  if (status === "delivered") return english(hasBill ? "Hello, thank you for coming to {b}. The bill for your vehicle {a} is here: {c}" : "Hello, thank you for coming to {b}. The details of your vehicle {a} are here: {c}", v);
  if (status === "ready") return english(hasBill ? "Hello, your vehicle {a} is ready at {b}. See your bill and pay here: {c}" : "Hello, your vehicle {a} is ready at {b}. You can see it here, and your bill will show on the same page: {c}", v);
  return english("Hello, your vehicle {a} is with {b}. Follow the work here: {c}", v);
}

/**
 * The one link a customer needs for this car: status, estimate to approve, and the bill to pay.
 * Everyone who can open the job may send it, mechanics too. Where the number is hidden from the role,
 * WhatsApp opens on its contact list instead; the number is never shown.
 */
export function SendCarLink({ jobId, status, hasBill, phone, plate, garage }: { jobId: string; status: string; hasBill: boolean; phone?: string | null; plate?: string | null; garage?: string | null }) {
  const tr = useT();
  const [shown, setShown] = useState<{ url: string; copied: boolean } | null>(null);
  const send = useMutation({
    mutationFn: async (w: Window | null) => {
      try {
        const { url } = await apiC.statusLink(jobId);
        const to = waLink(phone, carLinkText({ status, hasBill, plate, garage, url }));
        if (w) w.location.href = to; else window.location.assign(to);
      } catch (e) { w?.close(); throw e; }
    },
  });
  const copy = useMutation({
    mutationFn: async () => {
      const { url } = await apiC.statusLink(jobId);
      // some phones refuse to copy after a wait; the link is then shown so it can be copied by hand
      const copied = !!navigator.clipboard && await navigator.clipboard.writeText(url).then(() => true, () => false);
      setShown({ url, copied });
    },
  });
  if (status === "cancelled") return null;
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={tr("Link for the customer")}>
      <div className="flex flex-wrap gap-2">
        {/* the window is opened inside the click, before the server call, so the popup blocker lets it through */}
        <Btn kind="secondary" type="button" className="flex-1" disabled={send.isPending} onClick={() => send.mutate(window.open("about:blank", "_blank"))}><Ico d={ICON.send} />{tr("Send on WhatsApp")}</Btn>
        <Btn kind="secondary" type="button" disabled={copy.isPending} onClick={() => copy.mutate()}>{tr("Copy link")}</Btn>
      </div>
      <span className="text-[13px] leading-[1.45] text-muted">{tr("One link for this car: the customer sees the work, says yes to the estimate and pays the bill.")}</span>
      {shown && (shown.copied
        ? <span role="status" className="text-[13px] font-semibold text-[#135c32]">{tr("Link copied")}</span>
        : <input readOnly aria-label={tr("Link for the customer")} value={shown.url} onFocus={(e) => e.target.select()} className="min-h-11 w-full rounded-xl border border-line px-3 font-mono text-[13px]" />)}
      <ErrorNote error={send.error ?? copy.error} />
    </div>
  );
}
