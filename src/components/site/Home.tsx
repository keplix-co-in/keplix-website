import Link from "next/link";
import { OPENS_TEXT } from "@/lib/launch";
import { AppTour } from "./AppTour";
import { LaunchTimer } from "./LaunchTimer";
import { LoginLink } from "./LoginLink";
import { Street } from "./Street";

/**
 * The one page of the website. The home page design is the "Main" board on the design canvas; keep the two the same.
 * `closedAt` is the server's clock while the site is not open yet: the time left then stands in place of the sign-up buttons, which
 * would lead to a closed page.
 */
export function Home({ closedAt }: { closedAt?: number }) {
  const closed = closedAt !== undefined;
  return (
    <main className="kx-site" style={{ overflowX: "clip" }}>
      <Hero closedAt={closedAt} />
      <PromiseRow />
      <Story />
      <AppTour />
      <Doors closed={closed} />
      <Plans closed={closed} />
      <Questions />
      <Closing closed={closed} />
    </main>
  );
}

function Hero({ closedAt }: { closedAt?: number }) {
  return (
    <section className="hr" style={{ background: "#c8102e", color: "#fff", overflowX: "clip", minHeight: "clamp(620px,54vw,800px)", display: "flex", flexDirection: "column" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box", flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", paddingTop: "32px", paddingBottom: "20px" }}>
        <div className="hw" style={{ fontFamily: "var(--kx-head)", fontWeight: 800, fontStretch: "125%", fontSize: "clamp(66px,14vw,190px)", lineHeight: 0.86, letterSpacing: "-.03em", paddingTop: ".1em" }}>
          KEPLIX
        </div>
        <h1 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.02, letterSpacing: "-.02em", textWrap: "balance", fontSize: "clamp(28px,3.4vw,46px)", marginTop: "14px" }}>
          Run your garage from your phone
        </h1>
        <p style={{ fontSize: "clamp(18px,1.5vw,20px)", lineHeight: 1.5, margin: "12px 0 24px", maxWidth: "52ch" }}>
          Garage management software for Indian car and bike workshops: job cards, estimates on WhatsApp, GST bills and UPI payments.
        </p>
        {closedAt !== undefined ? (
          <>
            <LaunchTimer serverNow={closedAt} />
            <p style={{ fontSize: "20px", fontWeight: 600, lineHeight: 1.4, textWrap: "balance" }}>Opens on {OPENS_TEXT}</p>
          </>
        ) : (
          <>
            <Link className="b bw" href="/signup" style={{ display: "inline-flex", alignItems: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#fff", color: "#9d0c24", border: "2px solid #fff", minWidth: "220px", justifyContent: "center", fontSize: "20px" }}>
              Start free
            </Link>
            <p style={{ fontSize: "17px", marginTop: "10px" }}>
              {"Already use it? "}
              <LoginLink />
            </p>
          </>
        )}
      </div>
      <Street />
    </section>
  );
}

function PromiseRow() {
  return (
    <section style={{ padding: "clamp(40px,5vw,68px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box", textAlign: "center" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", maxWidth: "20ch", margin: "0 auto" }}>
          One place for the whole garage
        </h2>
        <p style={{ fontSize: "18px", lineHeight: 1.55, margin: "12px auto 0", maxWidth: "50ch" }}>
          Job card software, garage billing and parts stock in one app, for a car workshop or a two-wheeler service centre.
        </p>
        <ul className="sh" style={{ display: "grid", gridTemplateColumns: "repeat(6,minmax(0,1fr))", gap: "18px 8px", margin: "28px 0" }}>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M3 16v-4l2.500-5h10L19 12l2 1v3zM7.500 18a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600zM16.500 18a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600zM5 12h13" />
            </svg>
            Car repair
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M6 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15l4-5h5l3 5M10 10l3 5M14 7h2l1 3" />
            </svg>
            Two-wheeler
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M4 4h12v5H4zM16 6h4v6h-9v3M9.500 15h3v6h-3z" />
            </svg>
            Dent and paint
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM12 3v5.500M12 15.500V21M3 12h5.500M15.500 12H21" />
            </svg>
            Tyre and battery
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500" />
            </svg>
            AC repair
          </li>
          <li style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "17px", lineHeight: 1.3 }}>
            <svg aria-hidden="true" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#c8102e" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
              <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
            </svg>
            EV and multi-brand
          </li>
        </ul>
        <dl className="fc" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", border: "2px solid #1c1c1c", borderRadius: "14px" }}>
          <div style={{ padding: "18px 20px 16px" }}>
            <dt style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "34px", lineHeight: 1.15 }}>
              ₹0
            </dt>
            <dd style={{ fontSize: "17px", lineHeight: 1.4, color: "#5a5557" }}>
              taken from what your customers pay you
            </dd>
          </div>
          <div style={{ padding: "18px 20px 16px", borderLeft: "2px solid #1c1c1c" }}>
            <dt style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "34px", lineHeight: 1.15 }}>
              30 days
            </dt>
            <dd style={{ fontSize: "17px", lineHeight: 1.4, color: "#5a5557" }}>
              free, with everything included
            </dd>
          </div>
          <div style={{ padding: "18px 20px 16px", borderLeft: "2px solid #1c1c1c" }}>
            <dt style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "34px", lineHeight: 1.15 }}>
              1 link
            </dt>
            <dd style={{ fontSize: "17px", lineHeight: 1.4, color: "#5a5557" }}>
              for your customer. No app to install
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

function Story() {
  return (
    <section className="sy" style={{ padding: "0 0 clamp(44px,5vw,72px)" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", textAlign: "center" }}>
          Follow one car
        </h2>
        <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", textAlign: "center", margin: "10px auto 0" }}>
          Five steps, and you do them all from the phone.
        </p>
        <div className="sr">
          <div className="sd" aria-hidden="true">
            <div className="sl" />
            <div className="sc2">
              <svg aria-hidden="true" viewBox="0 0 120 60" style={{ display: "block", width: "100%" }}>
                <rect x="16" y="1" width="20" height="58" rx="4" fill="#1c1c1c" />
                <rect x="82" y="1" width="20" height="58" rx="4" fill="#1c1c1c" />
                <rect x="2" y="5" width="116" height="50" rx="17" fill="#fff" />
                <path d="M78 12q12 18 0 36l-14-5V17zM22 14q-6 16 0 32l12-4V18z" fill="#23282c" />
                <path d="M36 11h26l-3 4H39zM36 49h26l-3-4H39z" fill="#23282c" />
                <path d="M112 12v8M112 40v8" stroke="#f6b21a" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
          <ol>
            <li className="s0">
              <div className="sv" aria-hidden="true">
                <span style={{ display: "inline-flex", alignItems: "stretch", background: "#fff", border: "2px solid #1c1c1c", borderRadius: "5px", overflow: "hidden", fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "112%", fontSize: "18px", lineHeight: 1, color: "#000", whiteSpace: "nowrap" }}>
                  <span aria-hidden="true" style={{ background: "#0b3d91", color: "#fff", fontSize: "8px", display: "flex", alignItems: "flex-end", padding: "4px 4px" }}>
                    IND
                  </span>
                  <span style={{ padding: "6px 8px 5px", letterSpacing: ".04em" }}>
                    DL 8C AB 1234
                  </span>
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The car comes in
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                Photos, damage marks and a signature, on your phone.
              </p>
            </li>
            <li className="s1">
              <div className="sv" aria-hidden="true">
                <span className="sb" style={{ background: "#146c3a" }}>
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12.500l4.500 4.500L19 7.500" />
                  </svg>
                </span>
                <b>
                  ₹2,800
                </b>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The customer says yes
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                They open your link and tick the work they want.
              </p>
            </li>
            <li className="s2">
              <div className="sv" aria-hidden="true">
                <span className="pg">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The work gets done
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                Your mechanic sees the job. The customer sees each step.
              </p>
            </li>
            <li className="s3">
              <div className="sv" aria-hidden="true">
                <b>
                  ₹3,304
                </b>
                <span className="pd">
                  Paid
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The bill is paid
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                A GST bill with a UPI code. The money goes to your bank.
              </p>
            </li>
            <li className="s4">
              <div className="sv" aria-hidden="true">
                <span className="gp">
                  Gate pass
                </span>
              </div>
              <h3 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "22px", lineHeight: 1.25, margin: "0" }}>
                The car goes home
              </h3>
              <p style={{ fontSize: "17px", lineHeight: 1.45, color: "#5a5557", margin: "4px 0 0" }}>
                A gate pass at the door, and the history is saved.
              </p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

function Doors({ closed }: { closed: boolean }) {
  return (
    <section style={{ padding: "clamp(44px,5.5vw,76px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", textAlign: "center", marginBottom: "24px" }}>
          What do you run?
        </h2>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "minmax(0,3fr) minmax(0,2fr)", gap: "20px" }}>
          <div style={{ border: "3px solid #1c1c1c", display: "flex", flexDirection: "column" }}>
            <div className="shut" aria-hidden="true" style={{ height: "50px", transformOrigin: "top", background: "repeating-linear-gradient(180deg,#c8102e 0 17px,#9d0c24 17px 20px)", borderBottom: "6px solid #1c1c1c" }} />
            <div style={{ padding: "22px clamp(18px,2.4vw,30px) 26px" }}>
              <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", fontSize: "34px" }}>
                A garage
              </h2>
              <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", margin: "8px 0 18px" }}>
                {closed ? `Opens on ${OPENS_TEXT}. Free for your first 30 days.` : "Open now. Free for 30 days, and you can send your first estimate today."}
              </p>
              {!closed && (
                <Link className="b br" href="/signup" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "19px", lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#c8102e", color: "#fff", border: "2px solid transparent" }}>
                  Open my garage
                </Link>
              )}
            </div>
          </div>
          <div style={{ border: "3px solid #1c1c1c", background: "repeating-linear-gradient(180deg,#d9d3d4 0 17px,#b9b1b3 17px 20px)", display: "grid", placeItems: "center", padding: "18px", boxSizing: "border-box" }}>
            <div style={{ background: "#fff", border: "3px solid #1c1c1c", padding: "16px 20px 10px", maxWidth: "320px" }}>
              <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", fontSize: "28px" }}>
                A dealership
              </h2>
              <p style={{ fontSize: "17px", lineHeight: 1.5, margin: "6px 0 2px" }}>
                Coming soon. We are building it after the garage.
              </p>
              <a className="lk" href="mailto:support@keplix.co.in" style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", fontWeight: 600, fontSize: "17px", textUnderlineOffset: "4px" }}>
                Write to us about it
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Plans({ closed }: { closed: boolean }) {
  return (
    <section id="plans" style={{ padding: "clamp(44px,5.5vw,76px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", maxWidth: "20ch" }}>
          30 days free. Then pick a plan.
        </h2>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "auto minmax(0,1fr) auto", gap: "14px 32px", alignItems: "center", background: "#c8102e", color: "#fff", padding: "20px clamp(18px,2.6vw,32px)", margin: "22px 0 26px" }}>
          <p style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "clamp(44px,5vw,64px)", lineHeight: 1 }}>
            ₹0
          </p>
          <p style={{ fontSize: "19px", lineHeight: 1.5, maxWidth: "52ch" }}>
            For your first 30 days you get everything in Workshop Pro. We do not ask for any payment to start.
          </p>
          {closed ? <p style={{ fontWeight: 600, fontSize: "19px", lineHeight: 1.3 }}>From 1 January 2027</p> : (
            <Link className="b bw" href="/signup" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "19px", lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#fff", color: "#9d0c24", border: "2px solid #fff" }}>
              Start my 30 days
            </Link>
          )}
        </div>
        <div style={{ overflowX: "auto", position: "relative" }}>
          <table className="pt fit" style={{ width: "100%", minWidth: "0px" }}>
            <thead>
              <tr>
                <th scope="col" style={{ verticalAlign: "top", width: "44%", textAlign: "left", padding: "10px 16px 10px 0px", borderBottom: "2px solid #1c1c1c", fontSize: "16px", fontWeight: 600, color: "#5a5557" }}>
                  <br />
                </th>
                <th scope="col" style={{ verticalAlign: "top", width: "28%", textAlign: "left", padding: "10px 16px 10px 16px", borderBottom: "2px solid #1c1c1c", fontSize: "16px", fontWeight: 600, color: "#5a5557" }}>
                  <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", lineHeight: 1.1, color: "#1c1c1c" }}>
                    Workshop Starter
                  </span>
                  <span style={{ display: "block", fontSize: "17px", fontWeight: 600, color: "#1c1c1c", marginTop: "4px" }}>
                    ₹999 a month
                  </span>
                  <span className="tg" style={{ display: "block", fontWeight: 400, fontSize: "16px", lineHeight: 1.35 }}>
                    The daily work and the money
                  </span>
                </th>
                <th scope="col" style={{ verticalAlign: "top", width: "28%", textAlign: "left", padding: "10px 16px 10px 16px", borderBottom: "2px solid #1c1c1c", fontSize: "16px", fontWeight: 600, color: "#5a5557" }}>
                  <span style={{ display: "block", fontFamily: "var(--kx-head)", fontWeight: 700, fontSize: "24px", lineHeight: 1.1, color: "#1c1c1c" }}>
                    Workshop Pro
                  </span>
                  <span style={{ display: "block", fontSize: "17px", fontWeight: 600, color: "#1c1c1c", marginTop: "4px" }}>
                    ₹2,499 a month
                  </span>
                  <span className="tg" style={{ display: "block", fontWeight: 400, fontSize: "16px", lineHeight: 1.35 }}>
                    For garages that keep parts or have a bigger team
                  </span>
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Job cards
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  No limit
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  No limit
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Check-in with car photos, damage marks and signature
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Estimates, customer approval and appointments
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  GST bills, UPI payments, dues and expenses
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Closing the day, and GST and Tally files for your CA
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Staff attendance
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Staff logins besides yours
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  5
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  No limit
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Stock, purchases and suppliers
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Service reminders, reviews and complaints
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Salary, advances and incentives
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
              <tr>
                <th scope="row" style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 0px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 600 }}>
                  Reports on earnings, work and stock
                </th>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ color: "#5a5557" }}>
                    No
                  </span>
                </td>
                <td style={{ textAlign: "left", verticalAlign: "top", padding: "14px 16px 14px 16px", borderBottom: "1px solid #e5dfe0", fontSize: "17px", lineHeight: 1.45, fontWeight: 400 }}>
                  <span style={{ display: "inline-flex", color: "#146c3a" }}>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                      <path d="M5 12.500l4.500 4.500L19 7" />
                    </svg>
                    <span style={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clipPath: "inset(50%)" }}>
                      Yes
                    </span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: "17px", lineHeight: 1.55, color: "#5a5557", marginTop: "14px", maxWidth: "70ch" }}>
          Prices are for one garage and GST at 18% is extra: ₹1,178.82 and ₹2,948.82 with GST. You can move between the two plans.
        </p>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "10px 32px", alignItems: "center", marginTop: "28px", padding: "20px clamp(18px,2.6vw,32px)", border: "3px solid #1c1c1c", borderTop: "18px solid #5a5557", background: "#f7f5f5" }}>
          <div>
            <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", fontSize: "28px" }}>
              Dealership: coming soon
            </h2>
            <p style={{ fontSize: "18px", lineHeight: 1.55, maxWidth: "62ch", marginTop: "4px" }}>
              A separate plan for car and bike dealers. The price is not decided yet.
            </p>
          </div>
          <a className="lk" href="mailto:support@keplix.co.in" style={{ display: "inline-flex", alignItems: "center", minHeight: "44px", fontWeight: 600, fontSize: "17px", textUnderlineOffset: "4px" }}>
            Write to us about it
          </a>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section id="questions" style={{ padding: "clamp(44px,5.5vw,76px) 0", borderTop: "1px solid #e5dfe0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" }}>
        <div className="st" style={{ display: "grid", gridTemplateColumns: "minmax(0,4fr) minmax(0,8fr)", gap: "20px 48px" }}>
          <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance" }}>
            Questions garages ask
          </h2>
          <div>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Does it work for a bike or two-wheeler garage?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                Yes. Bikes, scooters and cars use the same job card, estimate and GST bill. A bike service centre, a car workshop and a multi-brand garage can all run on it.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Is there free garage software here?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                KEPLIX is free for 30 days with everything included, then you pick a paid plan. The garage bill maker on this site is always free and needs no account.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Does KEPLIX take a cut of my payments?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                No. The customer pays your own UPI ID, and the money goes straight to your bank. KEPLIX only charges for the plan.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Can my staff use it in Hindi?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                Yes. The app screens switch between English and Hindi. Bills and the pages your customers open are in English.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                Do I need a computer?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                No. It runs in the browser on any phone. A computer works too.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                How do mechanics sign in?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                With their mobile number and a 6-digit PIN they choose. They see their own jobs, not your prices or your takings.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                What happens after the 30 free days?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                You pick Workshop Starter or Workshop Pro. Until you do, you can open and download everything you saved, but you cannot add new work. Nothing is deleted because the free days ended.
              </p>
            </details>
            <details style={{ borderBottom: "1px solid #e5dfe0" }}>
              <summary style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "16px", minHeight: "60px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "20px", lineHeight: 1.3, padding: "6px 0" }}>
                How do I pay for a plan?
                <span className="pl" style={{ display: "inline-flex", color: "#c8102e" }}>
                  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
                    <path d="M12 5v14M5 12h14" />
                  </svg>
                </span>
              </summary>
              <p style={{ fontSize: "17px", lineHeight: 1.6, padding: "0 40px 20px 0", maxWidth: "66ch" }}>
                By UPI, one month at a time. Nothing is charged automatically.
              </p>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}

function Closing({ closed }: { closed: boolean }) {
  return (
    <section style={{ background: "#c8102e", color: "#fff", padding: "clamp(40px,5vw,64px) 0" }}>
      <div style={{ width: "100%", maxWidth: "1200px", margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box", textAlign: "center" }}>
        <h2 style={{ fontFamily: "var(--kx-head)", fontWeight: 700, fontStretch: "108%", fontSize: "clamp(28px,3.4vw,44px)", lineHeight: 1.08, letterSpacing: "-.015em", textWrap: "balance", maxWidth: "22ch", margin: "0 auto" }}>
          Put the next car that comes in on KEPLIX
        </h2>
        <p style={{ fontSize: "18px", lineHeight: 1.5, margin: "10px auto 24px", maxWidth: "52ch" }}>
          {closed ? `KEPLIX opens on ${OPENS_TEXT}. Your first 30 days are free.` : "Sign up with your phone, add the number plate, and send your first estimate today."}
        </p>
        {!closed && (
          <Link className="b bw" href="/signup" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: "52px", boxSizing: "border-box", padding: "6px 24px", borderRadius: "8px", fontFamily: "var(--kx-head)", fontWeight: 650, fontSize: "19px", lineHeight: 1.2, textDecoration: "none", textAlign: "center", background: "#fff", color: "#9d0c24", border: "2px solid #fff" }}>
            Start free
          </Link>
        )}
      </div>
    </section>
  );
}
