"use client";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { ROOM_ART } from "./homeArt";
import { LAPTOP_ONLY, ROOMS } from "./screens";

/** The rooms as they stand in the building: the top floor first. */
const BUILDING = [4, 5, 6, 1, 2, 3] as const;

/** Tap a room to see its real screens. The arrows and a swipe go on into the next room. */
export function Rooms() {
  const [at, setAt] = useState({ room: 0, n: 0 });
  const picks = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const room = ROOMS[at.room], screen = room.screens[at.n];

  // On a phone the names are one long row: keep the chosen one in view without moving the page.
  useEffect(() => {
    const row = picks.current, on = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && on && row.scrollWidth > row.clientWidth) row.scrollLeft = on.offsetLeft - row.offsetLeft - 16;
  }, [at]);

  const step = (by: 1 | -1) => setAt(({ room: r, n }) => {
    if (ROOMS[r].screens[n + by]) return { room: r, n: n + by };
    const next = (r + by + ROOMS.length) % ROOMS.length;
    return { room: next, n: by > 0 ? 0 : ROOMS[next].screens.length - 1 };
  });
  const swipe = (e: TouchEvent) => {
    const from = start.current, to = e.changedTouches[0];
    start.current = null;
    if (!from || !to) return;
    const x = to.clientX - from.x, y = to.clientY - from.y;
    if (Math.abs(x) > 50 && Math.abs(x) > 2 * Math.abs(y)) step(x < 0 ? 1 : -1);
  };

  return (
    <>
      <div className={at.room ? "bld" : "bld all"} role="group" aria-label="Rooms of the garage">
        <button type="button" className="roof" aria-pressed={!at.room} onClick={() => setAt({ room: 0, n: 0 })}><b>KEPLIX</b><span>{ROOMS[0].name}</span></button>
        <div className="rooms">
          {BUILDING.map((r) => (
            <button key={r} type="button" className="room" aria-pressed={at.room === r} onClick={() => setAt({ room: r, n: 0 })}>{ROOM_ART[r]}<span className="nm">{ROOMS[r].name}</span></button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 26 }}>
        <div className="say"><h3>{room.title}</h3><p>{room.text}</p></div>
        <div className="pick" ref={picks} role="group" aria-label={`Screens in ${room.name}`}>
          {room.screens.map((s, n) => <button key={s.key} type="button" aria-pressed={n === at.n} onClick={() => setAt({ room: at.room, n })}>{s.name}</button>)}
        </div>
        <div className="nowb">
          <p aria-live="polite">{room.name}: {screen.name} ({at.n + 1} of {room.screens.length})</p>
          <div className="ar">
            <button type="button" aria-label="Previous screen" onClick={() => step(-1)}><Arrow d="M15 5l-7 7 7 7" /></button>
            <button type="button" aria-label="Next screen" onClick={() => step(1)}><Arrow d="M9 5l7 7-7 7" /></button>
          </div>
        </div>
        <figure className={screen.key === LAPTOP_ONLY ? "win view" : "win view ph"} onTouchStart={(e) => { start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }} onTouchEnd={swipe}>
          <div className="bar" aria-hidden="true"><i /><i /><i /><span>keplix.co.in/app/{screen.path}</span></div>
          <picture>
            {screen.key !== LAPTOP_ONLY && <source media="(max-width:700px)" srcSet={`/screens/${screen.key}-p.webp`} />}
            <img src={`/screens/${screen.key}-d.webp`} width={1280} height={800} loading="lazy" alt={`The ${screen.name} screen in the KEPLIX app, with sample data`} />
          </picture>
        </figure>
        <p className="hint">These are the real KEPLIX screens, filled with sample cars, names and amounts.</p>
      </div>
    </>
  );
}

const Arrow = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true"><path d={d} /></svg>;
