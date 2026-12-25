"use client";
import { useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { getToken } from "@/lib/session";
import { pushState, pushWho, turnOffPush, turnOnPush } from "@/lib/push";
import { tk, useLang, useT } from "@/lib/i18n";
import { useMe } from "@/hooks/useMe";
import { Button, ErrorNote } from "@/components/ui";
import { Toggle } from "@/components/work/Toggle";

/** Names of the kinds the server can send (src/modules/inbox/push.ts KINDS there). It returns only the ones this person's role may get. */
export const PUSH_KINDS: Record<string, string> = {
  job_given: tk("A job is given to me"), work_approved: tk("Extra work or a part is approved"), booking: tk("New online booking"),
  car_ready: tk("A vehicle is ready to give back"), upi_paid: tk("A customer says they paid by UPI"), estimate: tk("A customer answers an estimate"),
  part_asked: tk("A mechanic asks for a part"), complaint: tk("New complaint"), expense: tk("An expense needs my approval"),
  summary: tk("Morning summary"), plan: tk("My KEPLIX plan is about to end"),
};
const noSub = () => () => {};

export function PushCard() {
  const tr = useT(); const lang = useLang(); const qc = useQueryClient(); const { data: me } = useMe();
  const who = me ? pushWho(me) : "";
  const mounted = useSyncExternalStore(noSub, () => true, () => false);
  const q = useQuery({ queryKey: ["push"], queryFn: api.push });
  const here = useQuery({ queryKey: ["push-here", who], queryFn: () => pushState(who), enabled: mounted && !!who, staleTime: 0 });
  const [closed, setClosed] = useState(false); // the person closed the browser's question without answering
  const refresh = () => { qc.invalidateQueries({ queryKey: ["push"] }); qc.invalidateQueries({ queryKey: ["push-here"] }); };
  const on = useMutation({
    mutationFn: () => turnOnPush(q.data!.publicKey!, who, lang, api.addPushDevice),
    onSuccess: (s) => setClosed(s === "off"), onSettled: refresh,
  });
  const off = useMutation({ mutationFn: async () => turnOffPush(await getToken()), onSettled: refresh });
  const kinds = useMutation({ mutationFn: api.setPushOff, onSuccess: (r) => qc.setQueryData(["push"], (d: typeof q.data) => d && { ...d, off: r.off }) });

  const state = here.data;
  const text = "m-0 text-sm text-ink-2";
  const list = (q.data?.kinds ?? []).filter((k) => PUSH_KINDS[k]);
  const offNow = q.data?.off ?? [];
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-[18px]">
      <h2 className="m-0 text-[15px] font-[650]">{tr("Notifications on this device")}</h2>
      {q.isError ? <ErrorNote error={q.error} />
        : !q.data || !state ? <p className={text}>{tr("Checking…")}</p>
        : !q.data.publicKey ? <p className={text}>{tr("These are not ready yet. Everything new shows on this page.")}</p>
        : state === "iphone" ? <p className={text}>{tr("On an iPhone or iPad, first add KEPLIX to the home screen: tap Share, then Add to Home Screen. Open KEPLIX from there and turn this on.")}</p>
        : state === "unsupported" ? <p className={text}>{tr("This browser cannot show notifications. Open KEPLIX in Chrome to get them.")}</p>
        : state === "blocked" ? <p className={text}>{tr("Notifications are blocked for KEPLIX. Allow them in the browser's site settings, then open this page again.")}</p>
        : state === "on" ? <>
            <p className={text}>{tr("On. You get a message even when KEPLIX is closed. Nothing comes between 9 at night and 8 in the morning.")}</p>
            <Button variant="ghost" disabled={off.isPending} onClick={() => off.mutate()}>{tr("Turn off on this device")}</Button>
          </>
        : <>
            <p className={text}>{tr("Get a message on this phone or computer even when KEPLIX is closed. It never shows a customer's name, number or amount.")}</p>
            <Button disabled={on.isPending} onClick={() => on.mutate()}>{on.isPending ? tr("Turning on…") : tr("Turn on notifications")}</Button>
            {closed && <p className={text}>{tr("The browser did not get a yes. Tap again and choose Allow.")}</p>}
          </>}
      {on.isError && <ErrorNote error={on.error} />}
      {!!q.data?.publicKey && (state === "on" || q.data.devices > 0) && list.length > 0 && (
        <div className="flex flex-col border-t border-line-soft pt-1">
          <span className="py-2 text-sm font-semibold">{tr("Tell me when")}</span>
          {list.map((k) => (
            <div key={k} className="flex min-h-11 items-center justify-between gap-3 text-sm">
              <span>{tr(PUSH_KINDS[k])}</span>
              <Toggle label={tr(PUSH_KINDS[k])} on={!offNow.includes(k)} disabled={kinds.isPending}
                onChange={(v) => kinds.mutate(v ? offNow.filter((x) => x !== k) : [...offNow, k])} />
            </div>
          ))}
          {kinds.isError && <ErrorNote error={kinds.error} />}
        </div>
      )}
    </section>
  );
}
