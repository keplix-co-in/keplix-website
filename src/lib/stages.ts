import { tk } from "@/lib/i18n";
/** The four stages of a job, the same on the job card, Today and the Jobs board. */
export const STAGES = [tk("Check-in"), tk("Estimate & work"), tk("Bill"), tk("Handover")] as const;
export type Stage = (typeof STAGES)[number];

export function stageOf(j: { status: string; billed?: boolean }): Stage {
  if (j.status === "delivered" || j.billed) return "Handover";
  if (j.status === "received") return "Check-in";
  return j.status === "ready" ? "Bill" : "Estimate & work";
}

/** How many cars stand in each stage, in the order of STAGES. */
export const stageCounts = (jobs: { status: string; billed?: boolean }[]) => STAGES.map((s) => jobs.filter((j) => stageOf(j) === s).length);

/** The jobs board opens on one stage with ?stage=…, in the order of STAGES. */
export const STAGE_KEYS = ["checkin", "work", "bill", "handover"] as const;
/** The stage a ?stage= link asks for; anything else = no filter. */
export const stageFromKey = (k: string | null): Stage | null => STAGES[STAGE_KEYS.indexOf(k as (typeof STAGE_KEYS)[number])] ?? null;

/** A job card opens the screen of the stage the job is in. Bill and handover are for people who make bills. */
export function jobHref(j: { id: string; status: string; billed?: boolean }, canBill: boolean): string {
  const stage = stageOf(j); const base = `/app/jobs/${j.id}`;
  if (stage === "Check-in") return `${base}/checkin`;
  if (stage === "Bill" && canBill) return `${base}/bill`;
  if (stage === "Handover" && canBill) return `${base}/handover`;
  return base;
}
