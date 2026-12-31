import Link from "next/link";
import type { ReactNode } from "react";
import { OPENS_TEXT } from "@/lib/launch";
import { ADDRESS, CIN, COMPANY, COMPANY_PHONE, SUPPORT_EMAIL } from "@/lib/site";
import { siteFonts } from "./fonts";
import "./site.css";

const GROUPS: [string, [string, string][]][] = [
  ["On this page", [["/#screens", "See the screens"], ["/#roles", "For your team"], ["/#plans", "Prices"], ["/#questions", "Questions"]]],
  ["Your garage", [["/signup", "Start free"], ["/login", "Owner log in"], ["/login/staff", "Staff log in"], ["/garage-bill-format", "Free bill maker"]]],
  ["Help and rules", [["/help", "Help"], ["/blog", "Guides"], ["/privacy", "Privacy"], ["/terms", "Terms and refunds"]]],
];
const pad = { width: "100%", maxWidth: 1200, margin: "0 auto", paddingLeft: "clamp(16px,4vw,32px)", paddingRight: "clamp(16px,4vw,32px)", boxSizing: "border-box" } as const;
const mark = { fontFamily: "var(--kx-head)", fontWeight: 800, fontStretch: "120%", letterSpacing: "-.02em", lineHeight: 1 } as const;
const foot = { display: "inline-flex", alignItems: "center", minHeight: 44, color: "#fff", fontSize: 17 } as const;

/** Before the opening (`closed`) only the links that already work are shown. */
function SiteFooter({ home, closed }: { home: boolean; closed: boolean }) {
  return (
    <footer className="kx-site" style={{ background: "#6f0819", color: "#fff" }}>
      <div style={{ ...pad, paddingTop: "clamp(32px,3.5vw,48px)", paddingBottom: 24 }}>
        <div className="fg">
          <div>
            <div style={{ ...mark, fontSize: 28 }}>KEPLIX</div>
            <p style={{ fontSize: 17, lineHeight: 1.5, marginTop: 10 }}>The Operating System for the Automotive Industry. Digitise. Connect. Transform.</p>
            <p style={{ fontSize: 17, lineHeight: 1.5, marginTop: 10 }}>Write to us about anything, dealerships too.</p>
            <div><a className="ft" href={`mailto:${SUPPORT_EMAIL}`} style={{ ...foot, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}>{SUPPORT_EMAIL}</a></div>
            <div><a className="ft" href={`tel:${COMPANY_PHONE.replace(/ /g, "")}`} style={{ ...foot, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 4 }}>{COMPANY_PHONE}</a></div>
          </div>
          {(closed ? GROUPS.slice(0, 1) : GROUPS).map(([name, links], i) => (
            <div key={name}>
              <p id={`foot-${i}`} style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>{i === 0 && !home ? "Home page" : name}</p>
              <ul aria-labelledby={`foot-${i}`}>
                {links.map(([href, text]) => <li key={href}><Link className="ft" href={href} style={foot}>{text}</Link></li>)}
              </ul>
            </div>
          ))}
          {closed && (
            <div style={{ gridColumn: "span 2" }}>
              <p style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>Opening soon</p>
              <p style={{ fontSize: 17, lineHeight: 1.5, marginTop: 10, maxWidth: "36ch" }}>Sign up, log in, help and guides open on {OPENS_TEXT}.</p>
            </div>
          )}
        </div>
        <p style={{ borderTop: "1px solid rgba(255,255,255,.3)", marginTop: 24, paddingTop: 16, fontSize: 16, lineHeight: 1.5 }}>{COMPANY}, {ADDRESS}. CIN: {CIN}</p>
      </div>
    </footer>
  );
}

/** Around every public page. No menu at the top, on purpose: every link is in the footer. Inner pages get the name, which goes home. */
export function SiteFrame({ children, home = false, closed = false }: { children: ReactNode; home?: boolean; closed?: boolean }) {
  return (
    <div className={`${siteFonts} kx-frame bg-white`}>
      {!home && (
        <div className="kx-site" style={{ background: "#c8102e" }}>
          <div style={pad}><Link href="/" aria-label="KEPLIX home page" style={{ ...mark, display: "inline-flex", alignItems: "center", minHeight: 60, color: "#fff", fontSize: 28, textDecoration: "none" }}>KEPLIX</Link></div>
        </div>
      )}
      {children}
      <SiteFooter home={home} closed={closed} />
    </div>
  );
}
