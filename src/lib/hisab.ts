import type { CashDay } from "./api";
import { shiftDay } from "./dates";

/** The day's takings by how they were paid. Null when the server did not send a summary. */
export function takings(d: CashDay) {
  const s = d.summary;
  if (!s) return null;
  return { totalPaise: s.collectedPaise, cashPaise: d.cashInPaise, upiPaise: s.upiPaise, otherPaise: Math.max(0, s.collectedPaise - s.upiPaise - d.cashInPaise) };
}

/** The day before, when the garage closes its days but missed that one. A garage that never closed a day is not nagged. */
export function missedDay(d: CashDay): string | null {
  const last = d.recent?.[0]?.date;
  const before = shiftDay(d.date, -1);
  return last && last < before ? before : null;
}

/** The note saved with the day. A UPI difference is added to it, so it is not lost when the page closes. */
export function closingNote(why: string, upi: { kepPaise: number; bankPaise: number | null }, words: (diff: number) => string) {
  const diff = upi.bankPaise === null ? 0 : upi.bankPaise - upi.kepPaise;
  return [why.trim(), diff === 0 ? "" : words(diff)].filter(Boolean).join(" · ");
}
