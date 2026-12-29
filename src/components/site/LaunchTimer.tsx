"use client";

import { useEffect, useState } from "react";
import { OPENS_AT, timeParts } from "@/lib/launch";

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Counts down to the opening. `serverNow` is the server's clock when the page was made, so a phone with a wrong clock still shows
 * the right time. At zero the page loads again and the server lets the visitor in.
 */
export function LaunchTimer({ serverNow }: { serverNow: number }) {
  const [left, setLeft] = useState(OPENS_AT - serverNow);
  useEffect(() => {
    // A sleeping phone can stop performance.now(), and the phone's clock can be changed: the one that moved further is right.
    const start = performance.now(), wall = Date.now();
    let asked = false;
    const tick = () => {
      const l = OPENS_AT - serverNow - Math.max(performance.now() - start, Date.now() - wall);
      setLeft(l);
      if (l <= 0 && !asked) { asked = true; window.location.reload(); }
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [serverNow]);

  const t = timeParts(left);
  const boxes: [string, number][] = [["days", t.days], ["hours", t.hours], ["minutes", t.minutes], ["seconds", t.seconds]];
  return (
    <div role="timer" aria-label="Time left until KEPLIX opens" className="ot">
      {boxes.map(([name, n]) => (
        <div key={name}>
          <div className="on">{two(n)}</div>
          <div className="ol">{name}</div>
        </div>
      ))}
    </div>
  );
}
