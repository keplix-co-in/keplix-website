"use client";

import { useEffect, useState } from "react";
import { OPENS_AT, timeParts } from "@/lib/launch";

const two = (n: number) => String(n).padStart(2, "0");

/**
 * Time left until the opening. `serverNow` is the server's clock when the page was made, so a phone with a wrong clock still shows
 * the right time. At zero the page loads again and the server lets the visitor in.
 */
function useTimeLeft(serverNow: number) {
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
  return left;
}

/** The big timer on the page shown in place of the ones that are not open yet. */
export function LaunchTimer({ serverNow }: { serverNow: number }) {
  const t = timeParts(useTimeLeft(serverNow));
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

/** The small timer in the home page hero, in the place of the sign-up button. It never stands at zero. */
export function HeroClock({ serverNow }: { serverNow: number }) {
  const left = useTimeLeft(serverNow), t = timeParts(left);
  if (left < 1000) return <div className="clock" role="status">Opening now</div>;
  return (
    <div className="clock" role="timer" aria-label="Time left until KEPLIX opens">
      <span>Opens in</span>
      {([[t.days, "d"], [two(t.hours), "h"], [two(t.minutes), "m"], [two(t.seconds), "s"]] as const).map(([n, unit]) => <span key={unit} className="u"><b>{n}</b>{unit}</span>)}
    </div>
  );
}
