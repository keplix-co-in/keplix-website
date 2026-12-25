"use client";

import { useSyncExternalStore } from "react";

/** Opening time: 1 January 2027, midnight in India. */
export const OPENS_AT = Date.parse("2027-01-01T00:00:00+05:30");

const secondsLeft = () => Math.max(0, Math.ceil((OPENS_AT - Date.now()) / 1000));
const everySecond = (tick: () => void) => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
};
// The page is built ahead of time, so the server cannot know the time left. It sends dashes of the same size.
const onServer = () => null;

const two = (n: number) => String(n).padStart(2, "0");

/** Time left until KEPLIX opens. Goes away by itself at the opening time. */
export function LaunchCountdown() {
  const left = useSyncExternalStore<number | null>(everySecond, secondsLeft, onServer);
  if (left === 0) return null;
  const parts: [string, string][] = left === null
    ? [["--", "days"], ["--", "hours"], ["--", "minutes"], ["--", "seconds"]]
    : [
        [two(Math.floor(left / 86400)), "days"],
        [two(Math.floor(left / 3600) % 24), "hours"],
        [two(Math.floor(left / 60) % 60), "minutes"],
        [two(left % 60), "seconds"],
      ];
  return (
    <div style={{ marginBottom: "24px" }}>
      <p id="kx-opens" style={{ fontSize: "18px", fontWeight: 600, marginBottom: "8px" }}>KEPLIX opens on 1 January 2027</p>
      <div role="timer" aria-labelledby="kx-opens" style={{ display: "flex", justifyContent: "center", gap: "8px" }}>
        {parts.map(([n, name]) => (
          <div key={name} style={{ width: "72px" }}>
            <div style={{ background: "#fff", color: "#1c1c1c", border: "2px solid #1c1c1c", borderRadius: "6px", fontFamily: "var(--kx-head)", fontWeight: 750, fontSize: "32px", lineHeight: "48px", fontVariantNumeric: "tabular-nums" }}>{n}</div>
            <div style={{ fontSize: "16px", lineHeight: 1.4, marginTop: "4px" }}>{name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
