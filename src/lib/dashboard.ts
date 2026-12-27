// Small sums for the Dashboard. Every number comes from the server; nothing here is made up when there is nothing to compare with.

/** How today stands against the earlier stretch. `null` = nothing to compare yet. */
export type Change = { kind: "up" | "down"; pct: number } | { kind: "same" } | { kind: "first" } | { kind: "none" } | null;

export function change(now: number | undefined, before: number | undefined): Change {
  if (now === undefined || before === undefined) return null;
  if (now === before) return { kind: now === 0 ? "none" : "same" };
  if (before <= 0) return { kind: "first" };
  const pct = Math.round((Math.abs(now - before) / before) * 100);
  return pct === 0 ? { kind: "same" } : { kind: now > before ? "up" : "down", pct };
}

export type Slice = { key: string; value: number };
export type Arc = { key: string; from: number; len: number };
/** Ring pieces as shares of 1, in the order given; empty and negative parts are left out. */
export function arcs(slices: Slice[]): Arc[] {
  const live = slices.filter((s) => s.value > 0);
  const total = live.reduce((n, s) => n + s.value, 0);
  let from = 0;
  return live.map((s) => { const a = { key: s.key, from, len: s.value / total }; from += a.len; return a; });
}
