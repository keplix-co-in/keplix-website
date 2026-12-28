import { tk } from "@/lib/i18n";
import { daysInMonth, monthIST, monthStartIST, shiftMonth, todayIST } from "@/lib/dates";

/** The one date choice that drives the whole Reports page. Dates are IST calendar days. */
export const PERIODS = [
  { key: "month", label: tk("This month") }, { key: "last", label: tk("Last month") }, { key: "three", label: tk("Last 3 months") },
  { key: "year", label: tk("This financial year") }, { key: "custom", label: tk("Choose dates") },
] as const;
export type PeriodKey = (typeof PERIODS)[number]["key"];
export interface Range { from: string; to: string }
type Tr = (en: string, vars?: Record<string, string | number | null | undefined>) => string;

export function periodRange(key: Exclude<PeriodKey, "custom">, now: number = Date.now()): Range {
  const to = todayIST(now); const m = monthIST(now);
  if (key === "last") { const p = shiftMonth(m, -1); return { from: `${p}-01`, to: `${p}-${String(daysInMonth(p)).padStart(2, "0")}` }; }
  if (key === "three") return { from: `${shiftMonth(m, -2)}-01`, to };
  if (key === "year") { const [y, mo] = m.split("-").map(Number) as [number, number]; return { from: `${mo >= 4 ? y : y - 1}-04-01`, to }; }
  return { from: monthStartIST(now), to };
}

const DAY = 86_400_000;
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
const iso = (n: number) => new Date(n).toISOString().slice(0, 10);
export const daysIn = (r: Range) => Math.round((ms(r.to) - ms(r.from)) / DAY) + 1;
/** The server takes at most a year at a time. */
export const rangeProblem = (r: Range): string | null => (!r.from || !r.to ? tk("Pick both dates.") : r.to < r.from ? tk("The last date is before the first date.") : daysIn(r) > 366 ? tk("Pick at most one year.") : null);

const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(ms(d)).toLocaleDateString("en-IN", { ...o, timeZone: "UTC" });
const isMonth = (r: Range) => r.from.slice(0, 7) === r.to.slice(0, 7) && r.from.endsWith("-01") && iso(ms(r.to) + DAY).endsWith("-01");

/** "1 to 30 November 2026", "1 September to 28 December 2026". */
export function rangeLong(r: Range, tr: Tr): string {
  const end = `${Number(r.to.slice(8))} ${fmt(r.to, { month: "long" })} ${r.to.slice(0, 4)}`;
  if (r.from === r.to) return end;
  const y = r.from.slice(0, 4) === r.to.slice(0, 4);
  const start = r.from.slice(0, 7) === r.to.slice(0, 7) ? `${Number(r.from.slice(8))}` : `${Number(r.from.slice(8))} ${fmt(r.from, { month: "long" })}${y ? "" : ` ${r.from.slice(0, 4)}`}`;
  return tr("{a} to {b}", { a: start, b: end });
}
/** Short name used inside sentences: "October" for a whole month, "1 to 28 Nov", "3 Sep to 28 Nov". */
export function rangeShort(r: Range, tr: Tr): string {
  if (isMonth(r)) return fmt(r.from, { month: "long" });
  const d = (x: string, mon: boolean) => `${Number(x.slice(8))}${mon ? ` ${fmt(x, { month: "short" })}` : ""}`;
  return r.from === r.to ? d(r.to, true) : tr("{a} to {b}", { a: d(r.from, r.from.slice(0, 7) !== r.to.slice(0, 7)), b: d(r.to, true) });
}

/** Above this many days a bar per week is too many, so bars become calendar months. */
export const BY_MONTH_AFTER = 120;
export const byMonth = (r: Range) => daysIn(r) > BY_MONTH_AFTER;
/** The bars of the page: 7-day steps from the first date (same steps as the server's jobs report), or calendar months for a long range. */
export function buckets(r: Range): Range[] {
  const out: Range[] = [];
  for (let a = r.from; a <= r.to;) {
    const last = byMonth(r) ? `${a.slice(0, 7)}-${String(daysInMonth(a.slice(0, 7))).padStart(2, "0")}` : iso(ms(a) + 6 * DAY);
    const to = last < r.to ? last : r.to;
    out.push({ from: a, to }); a = iso(ms(to) + DAY);
  }
  return out;
}
/** Text under a bar: "Apr" for months, "15-21" inside one month, "15 Nov" when the range crosses months. */
export function bucketLabel(b: Range, whole: Range): string {
  if (byMonth(whole)) return fmt(b.from, { month: "short" });
  if (whole.from.slice(0, 7) !== whole.to.slice(0, 7)) return `${Number(b.from.slice(8))} ${fmt(b.from, { month: "short" })}`;
  return b.from === b.to ? String(Number(b.from.slice(8))) : `${Number(b.from.slice(8))}-${Number(b.to.slice(8))}`;
}
/** Shares of 100 as whole numbers that always add up to exactly 100 (largest remainder first). */
export function outOf100(parts: number[]): number[] {
  const total = parts.reduce((s, p) => s + p, 0);
  if (total <= 0) return parts.map(() => 0);
  const raw = parts.map((p) => (p / total) * 100); const out = raw.map(Math.floor);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (let left = 100 - out.reduce((s, v) => s + v, 0), k = 0; left > 0; left--, k++) out[order[k % order.length]![1]]!++;
  return out;
}
