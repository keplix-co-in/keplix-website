"use client";
import { useState, type CSSProperties } from "react";

const ITEMS = [["Front brake pads", 2000], ["Labour and fitting", 800], ["Wiper blades", 450]] as const;
const STEPS = [
  ["Job card", "The mechanic sees only the approved work"],
  ["Stock", "The brake pads come out of the count"],
  ["GST bill", "Filled in, ready to send on WhatsApp"],
  ["Daily hisab", "When the customer pays, it is in today’s money"],
  ["Reports", "Profit and the GST file include this job"],
  ["Customer record", "Saved in the car’s history for the next visit"],
] as const;
const rs = (n: number) => "₹" + n.toLocaleString("en-IN");

/** A sample estimate to try: one yes from the customer moves every other part of KEPLIX along. */
export function EstimateDemo() {
  const [ticked, setTicked] = useState([true, true, false]);
  const [ok, setOk] = useState(false);
  const sub = ITEMS.reduce((sum, [, price], i) => sum + (ticked[i] ? price : 0), 0);
  const gst = sub * 0.18;
  const flip = (i: number) => { setTicked((t) => t.map((v, k) => (k === i ? !v : v))); setOk(false); };
  return (
    <section className="sec" id="estimate">
      <div className="w est">
        <div>
          <div>
            <h2>Enter it once. The rest fills itself.</h2>
            <p className="lead">The customer ticks the work on their own phone. From that one yes, every part of KEPLIX moves along. Approve the estimate and watch.</p>
          </div>
          <ol className={ok ? "steps flow ok" : "steps flow"}>
            {STEPS.map(([name, text], i) => <li key={name} style={{ "--i": i } as CSSProperties}><b>{name}</b><span>{text}</span></li>)}
          </ol>
        </div>
        <div className="phone">
          <span className="plate"><i /><span>DL 8C AB 1234</span></span>
          <p className="q">Tick the work you want done.</p>
          {ITEMS.map(([name, price], i) => (
            <button key={name} type="button" className="it" role="checkbox" aria-checked={ticked[i]} onClick={() => flip(i)}>
              <span className="bx"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" strokeWidth="3.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span>
              <span className="n"><s>{name}</s><small>Customer said no</small></span>
              <span className="p">{rs(price)}</span>
            </button>
          ))}
          <div className="sum" style={{ paddingTop: 12 }}><span>Subtotal</span><span>{rs(sub)}</span></div>
          <div className="sum"><span>GST 18%</span><span>{rs(gst)}</span></div>
          <div className="sum t" aria-live="polite"><span>Total</span><span>{rs(sub + gst)}</span></div>
          {ok && <div className="stamp" role="status">Approved</div>}
          <button type="button" className="btn" disabled={!sub} onClick={() => setOk(!ok)} style={{ width: "100%", marginTop: 14, background: "var(--green)", color: "#fff", opacity: sub ? 1 : 0.5 }}>
            {ok ? "Change it" : "Approve this work"}
          </button>
        </div>
      </div>
    </section>
  );
}
