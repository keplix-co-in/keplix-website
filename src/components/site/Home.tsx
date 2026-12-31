import Link from "next/link";
import { OPENS_TEXT } from "@/lib/launch";
import { SITE_PLANS, SUPPORT_EMAIL, WHATSAPP_DEALERSHIP, withGst } from "@/lib/site";
import { whatsappHref } from "@/components/marketing/shared";
import { EstimateDemo } from "./EstimateDemo";
import { DealershipArt, JourneyCar, ProArt, StarterArt } from "./homeArt";
import { HeroClock } from "./LaunchTimer";
import { LoginLink } from "./LoginLink";
import { Rooms } from "./Rooms";
import { ROOMS } from "./screens";
import { Street } from "./Street";
import { FloatingWhatsApp, WhatsAppButton } from "./WhatsApp";
import "./home.css";

/**
 * The one page of the website. The approved design is docs/garage-os/home-os-design in the parent folder; keep the two the same.
 * `closedAt` is the server's clock while the site is not open yet: the time left then stands in place of the sign-up buttons, which
 * would lead to a closed page. What a role can and cannot do must stay true to rbac/presets.ts on the server.
 */
export function Home({ closedAt }: { closedAt?: number }) {
  const closed = closedAt !== undefined;
  return (
    <main className="kx-home">
      <section className="hero">
        <div className="w">
          <p className="mark">KEPLIX</p>
          <p className="for">For car and two-wheeler garages</p>
          <h1>Run Your Entire Garage From One System.</h1>
          <p className="sub">Jobs, bills, udhar, stock and salaries in one place. On your laptop, tablet or phone.</p>
          <div className="cta">
            {closed ? <HeroClock serverNow={closedAt} /> : <Start look="b-white" />}
            <WhatsAppButton />
          </div>
          {closed ? <p className="note">Opens {OPENS_TEXT}. 30 days free, no card needed.</p> : <p className="note">No card needed. Paid monthly via UPI. Already use it? <LoginLink /></p>}
        </div>
        <div className="kx-site"><Street /></div>
      </section>
      <div className="trust">
        <ul className="w">
          {["Works on Laptop, PC, Tablet & Phone", "Separate Logins for Owner, Staff & CA", "₹0 Commission on Customer Payments", "English & Hindi UI"].map((t) => <li key={t}><Check size={22} />{t}</li>)}
        </ul>
      </div>
      <Why />
      <Screens />
      <Roles />
      <EstimateDemo />
      <section className="kinds">
        <div className="w">
          <h2>Made for every kind of garage</h2>
          <ul>{["Car repair", "Two-wheeler", "Dent and paint", "Tyre and battery", "AC repair", "EV and multi-brand"].map((k) => <li key={k}>{k}</li>)}</ul>
        </div>
      </section>
      <Plans closed={closed} />
      <Questions />
      <section className="end sec">
        <div className="w">
          <h2>Put the next car that comes in on KEPLIX</h2>
          <p className="lead" style={{ marginInline: "auto" }}>{closed ? `KEPLIX opens on ${OPENS_TEXT}. Your first 30 days are free.` : "Sign up on your laptop or phone, add the number plate, and send your first estimate today."}</p>
          <div className="cta">{!closed && <Start look="b-white" />}<WhatsAppButton /></div>
        </div>
      </section>
      <FloatingWhatsApp />
    </main>
  );
}

const Start = ({ look }: { look: string }) => <Link className={`btn ${look}`} href="/signup">Start Free 30-Day Trial</Link>;
const Check = ({ size }: { size: number }) => <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" /></svg>;

function Why() {
  const stops = [
    ["Digitise", "Job cards, car history, check-in photos and the daily register move from paper to one clean screen."],
    ["Connect", "Estimates, bills, gate passes and udhar reminders reach the customer on WhatsApp. Your team works on the same system."],
    ["Transform", "See your kharcha, stock, mechanics, salaries and growth, and decide with real numbers."],
  ];
  return (
    <section className="sec" id="why">
      <div className="w">
        <h2 style={{ maxWidth: "18ch" }}>The automotive industry deserves better technology.</h2>
        <p className="lead">Independent garages still run on paper registers, a diary, and kacchi parchi. KEPLIX brings your entire workshop onto one digital platform, so you spend less time chasing paperwork and more time growing your business.</p>
        <div className="stops">
          <div className="way" aria-hidden="true"><div className="l" /><div className="c"><JourneyCar /></div></div>
          <ol>{stops.map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}</ol>
        </div>
      </div>
    </section>
  );
}

function Screens() {
  const parts = [
    ["Workshop and floor control", "Appointments, check-in to check-out, and the live jobs board. See which mechanic is free and which car is still waiting."],
    ["Money, udhar and daily kharcha", "GST bills, UPI straight to you with ₹0 commission, daily expenses, udhar with ready WhatsApp reminders, and salaries."],
    ["Stock, customers and CA bill packs", "Know which part is about to finish. Find any car’s history by its number plate. Download the month’s bills for your CA."],
    ["Growth reports", "Which services bring the most money, how many customers come back, how each month compares, and which jobs earn too little."],
  ];
  return (
    <section className="scr sec" id="screens">
      <div className="w">
        <h2>Everything a garage needs, in plain language.</h2>
        <ul className="pil">{parts.map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}</ul>
        <p className="room1">Tap a room to see its real screens. There are {ROOMS.reduce((n, r) => n + r.screens.length, 0)} to look at.</p>
        <Rooms />
      </div>
    </section>
  );
}

const ROLES: { name: string; text: string; can: string[]; no?: string }[] = [
  { name: "Owner", text: "Sees everything, and decides what everyone else sees.", can: ["Money in, profit and growth reports", "Profit on every single job", "Udhar, daily expenses and the cash count", "Salaries, incentives and attendance", "Bill packs for the CA", "Adds staff and changes what each role can do"] },
  { name: "Manager", text: "Runs the floor from check-in to handover.", can: ["Live jobs board and appointments", "Gives work to mechanics", "Makes estimates and bills", "Follows up on udhar", "Looks after stock and purchases"], no: "Cannot see profit, buying prices or salaries" },
  { name: "Mechanic", text: "Sees only their own cars.", can: ["Their jobs for the day", "Work the customer said yes to", "Photos, notes and parts used", "Can open a new job or book a visit", "Signs in with mobile number and PIN"], no: "Cannot see cash, accounts or profit" },
  { name: "Receptionist", text: "Greets the customer and starts the job.", can: ["Appointments and online bookings", "Check-in and job cards", "Customer list and car history", "Which car is ready"], no: "Cannot see bills or money, unless the owner allows it" },
  { name: "CA / Accountant", text: "Gets clean records, with no paper bundles at month end.", can: ["Monthly bill packs and GST records", "Expenses and supplier payments", "Payments, udhar and day-end cash", "Sales, stock and profit reports"], no: "Cannot open the jobs board or change staff" },
];

function Roles() {
  return (
    <section className="mods sec" id="roles">
      <div className="w">
        <h2>One system. Separate logins for your whole team.</h2>
        <p className="lead">Each person signs in on their own laptop, tablet or phone and sees only their part. The owner decides who sees what.</p>
        <ul className="team">
          {ROLES.map((r) => (
            <li key={r.name} className={r.no ? undefined : "own"}>
              <div><h3>{r.name}</h3><p>{r.text}</p></div>
              <ul>{r.can.map((c) => <li key={c}><Check size={20} /><span>{c}</span></li>)}</ul>
              {r.no && <p className="no"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M8 11V8a4 4 0 0 1 8 0v3M5 11h14v10H5z" /></svg><span>{r.no}</span></p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const Gets = ({ title, items }: { title: string; items: string[] }) => <div className="in3"><h4>{title}</h4><ul>{items.map((t) => <li key={t}>{t}</li>)}</ul></div>;

function Plans({ closed }: { closed: boolean }) {
  const [starter, pro] = SITE_PLANS;
  const price = (rupees: number) => <div><p className="pr">₹{rupees.toLocaleString("en-IN")} <small>a month</small></p><p>₹{withGst(rupees)} with 18% GST</p></div>;
  const go = (look: string) => <div className="go3">{closed ? <p className="opn"><b>Opens {OPENS_TEXT}</b></p> : <Start look={look} />}</div>;
  const chat = whatsappHref(WHATSAPP_DEALERSHIP);
  return (
    <section className="sec" id="plans">
      <div className="w">
        <h2>30 days free. Then pick a plan.</h2>
        <p className="lead">The free month has everything in Pro. We don’t ask for any payment to start.</p>
        <div className="pl">
          <article className="p1">
            <div className="pic"><StarterArt /></div>
            <div className="nm3"><h3>{starter.name}</h3><p>The daily work and the money</p></div>
            {price(starter.rupees)}
            {go("b-line")}
            <Gets title="What you get" items={["Check-in with photos, damage marks and signature", "Estimates, customer approval and appointments", "GST bills, UPI, dues and expenses", "Closing the day, GST and Tally files", "Staff logins and attendance"]} />
          </article>
          <article className="p2">
            <div className="pic"><ProArt /></div>
            <div className="nm3"><h3>{pro.name}</h3><p>For garages that keep parts or have a bigger team</p></div>
            {price(pro.rupees)}
            {go("b-red")}
            <Gets title="Everything in Starter, and" items={["Stock, purchases and suppliers", "Service reminders, reviews and complaints", "Salary, advances and incentives", "More reports, with profit for each job", "Staff logins without a limit"]} />
          </article>
          <article className="p3">
            <div className="pic"><DealershipArt /></div>
            <div className="nm3"><h3>Dealership</h3><p>For vehicle dealers with a showroom and a service centre</p></div>
            <div><p className="pr">Coming soon</p><p>We will share the price before it opens.</p></div>
            <div className="go3"><a className="btn b-white" {...(chat ? { href: chat, target: "_blank", rel: "noreferrer" } : { href: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("KEPLIX Dealership plan")}` })}>Tell Me When It Opens</a></div>
            <Gets title="Everything in Pro, and we are planning" items={["Many branches in one account", "Reports that compare your branches", "Warranty and insurance claims", "Follow-up calls after each service", "Offers and campaigns for your customers"]} />
          </article>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  const all = [
    ["Does it work for bike garages?", "Yes. Cars, bikes and scooters each have their own check-in drawing, and you can keep both in one garage."],
    ["Is it free?", "The first 30 days are free, with everything in Pro. After that, plans start at ₹999 a month plus GST."],
    ["Do you take a cut of my customers’ payments?", "No. Customers pay you directly, in cash or to your own UPI. KEPLIX takes ₹0 commission."],
    ["Is it in Hindi?", "Yes. You can switch between English and Hindi in the app."],
    ["Which devices does it work on?", "Laptop, computer, tablet and phone. It opens in the browser, so there is nothing to install."],
    ["How do my mechanics sign in?", "With their mobile number and a 6-digit PIN. They see only their own work."],
    ["What happens after 30 days?", "You pick a plan and pay for the month. Nothing is taken automatically."],
    ["How do I pay?", "By UPI, month by month. No card is needed."],
  ];
  return (
    <section className="mods sec" id="questions">
      <div className="w faq">
        <h2>Questions garage owners ask</h2>
        <div>
          {all.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>{q}<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#c8102e" strokeWidth="2.5" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
