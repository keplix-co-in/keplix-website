"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, type TodayTrend } from "@/lib/api";
import { formatPaise } from "@/lib/money";
import { useT } from "@/lib/i18n";
import { arcs, change, type Change } from "@/lib/dashboard";
import { STAGES, STAGE_KEYS, stageCounts } from "@/lib/stages";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ArrowIcon, BarsIcon, BillIcon, BoxIcon, CarIcon, CashIcon, ClockIcon, HourglassIcon, MinusIcon, NextIcon, RupeeIcon, SpannerIcon, TickIcon, UpiIcon, WalletIcon } from "@/components/dashboard/art";

// The Dashboard: how the garage is doing, in numbers. Single cars live on the Jobs board; every number here opens its page.
// Who sees what: jobs.view_all = the car cards; money.view = every rupee; a mechanic = own jobs only; an accountant = money and dues, no cars.
// The server leaves out what a role may not see, so a missing field means "do not show", never zero.

const NAVY = "text-[#0d1430]", SOFT = "text-[#4f5a75]";
const CARD = "rounded-2xl border border-[#e4e9f4] bg-white shadow-[0_1px_3px_rgba(13,20,48,.05)]";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d1430]";
const TONE = {
  blue: { box: "border-[#c9dcfb] from-[#f3f8ff] to-[#e6f0ff]", icon: "bg-[#d5e5ff] text-[#1f5fd6]", line: "bg-[#1f5fd6]", art: "text-[#1f5fd6]" },
  orange: { box: "border-[#fbdcb8] from-[#fffaf3] to-[#ffefdb]", icon: "bg-[#ffe1bd] text-[#b85a00]", line: "bg-[#e07a10]", art: "text-[#e07a10]" },
  green: { box: "border-[#bfe8cf] from-[#f3fdf7] to-[#e1f7ea]", icon: "bg-[#c9f0d8] text-[#0a7a47]", line: "bg-[#0a9b5f]", art: "text-[#0a9b5f]" },
  purple: { box: "border-[#dccffb] from-[#faf7ff] to-[#efe8ff]", icon: "bg-[#e2d6ff] text-[#6a3bd1]", line: "bg-[#7c4be0]", art: "text-[#7c4be0]" },
  red: { box: "", icon: "bg-[#ffdfdd] text-[#c22f25]", line: "", art: "" },
} as const;
type Tone = keyof typeof TONE;
type Tr = ReturnType<typeof useT>;

export const greeting = (d = new Date()) => (d.getHours() < 12 ? "Good morning" : d.getHours() < 17 ? "Good afternoon" : "Good evening");
const firstName = (n?: string | null) => (n ?? "").trim().split(/\s+/)[0] ?? "";

function Dot({ tone, children, small }: { tone: Tone; children: ReactNode; small?: boolean }) {
  return <span className={`grid flex-none place-items-center rounded-full ${small ? "size-10" : "size-11 md:size-[58px]"} ${TONE[tone].icon}`}>{children}</span>;
}

/** "+1 vs yesterday" / "+12% vs yesterday"; plain words when there is nothing to compare with. */
function Versus({ c, count, tr }: { c: Change; count?: number; tr: Tr }) {
  if (!c) return null;
  const up = c.kind === "up" || c.kind === "first";
  const text = count !== undefined
    ? (count === 0 ? tr("Same as yesterday") : tr("{n} vs yesterday", { n: count > 0 ? `+${count}` : `−${-count}` }))
    : c.kind === "up" || c.kind === "down" ? tr("{n} vs yesterday", { n: `${up ? "+" : "−"}${c.pct}%` })
    : c.kind === "first" ? tr("Nothing by this time yesterday") : c.kind === "same" ? tr("Same as yesterday") : tr("Nothing yet today");
  const moved = c.kind !== "same" && c.kind !== "none";
  return <span className={`flex items-center gap-1 text-[13px] font-medium ${SOFT}`}>{moved && <ArrowIcon down={!up} className={`size-3.5 flex-none ${up ? "text-[#0a7a47]" : SOFT}`} />}{text}</span>;
}

function Stat({ tone, icon, art, label, value, note, href }: { tone: Tone; icon: ReactNode; art: ReactNode; label: string; value: string; note?: ReactNode; href: string }) {
  return (
    <Link href={href} className={`relative flex min-w-0 flex-col gap-2 overflow-hidden rounded-2xl border bg-gradient-to-br p-3.5 no-underline transition-shadow hover:shadow-md md:flex-row md:gap-4 md:p-5 ${TONE[tone].box} ${FOCUS}`}>
      <span aria-hidden className={`pointer-events-none absolute -bottom-2 -right-1 opacity-[.13] ${TONE[tone].art}`}>{art}</span>
      <Dot tone={tone}>{icon}</Dot>
      <span className="relative flex min-w-0 flex-col gap-1">
        <span className={`text-sm font-semibold leading-snug md:text-[15px] ${NAVY}`}>{label}</span>
        <span className={`text-[26px] font-extrabold leading-tight tracking-tight tabular-nums md:text-[32px] ${NAVY}`}>{value}</span>
        {note}
      </span>
    </Link>
  );
}

function Head({ icon, title, right }: { icon: ReactNode; title: string; right?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-3"><h2 className={`m-0 flex items-center gap-2.5 text-lg font-bold md:text-xl ${NAVY}`}>{icon}{title}</h2>{right}</div>;
}

type Money = { collectedPaise: number; upiPaise: number; cashPaise: number; otherPaise: number; expensesPaise?: number };
const RING = { upi: "#0a8f57", cash: "#8fdcb2", other: "#c4cbdb" };

function Ring({ m, tr }: { m: Money; tr: Tr }) {
  const parts = arcs([{ key: "upi", value: m.upiPaise }, { key: "cash", value: m.cashPaise }, { key: "other", value: m.otherPaise }]);
  const R = 58, C = 2 * Math.PI * R, gap = parts.length > 1 ? 3 : 0;
  const total = formatPaise(m.collectedPaise);
  return (
    <div className="relative mx-auto w-[200px] flex-none md:w-[220px]">
      <svg viewBox="0 0 150 150" role="img" aria-label={`${tr("Total")} ${total}. ${tr("UPI received")} ${formatPaise(m.upiPaise)}, ${tr("Cash received")} ${formatPaise(m.cashPaise)}`} className="block w-full -rotate-90">
        <circle cx="75" cy="75" r={R} fill="none" stroke="#edf1f8" strokeWidth="20" />
        {parts.map((a) => <circle key={a.key} cx="75" cy="75" r={R} fill="none" stroke={RING[a.key as keyof typeof RING]} strokeWidth="20" strokeDasharray={`${Math.max(a.len * C - gap, 1)} ${C}`} strokeDashoffset={-a.from * C} />)}
      </svg>
      <span aria-hidden className="absolute inset-0 flex flex-col items-center justify-center"><b className={`tabular-nums ${total.length > 9 ? "text-lg" : "text-2xl"} ${NAVY}`}>{total}</b><span className={`text-sm ${SOFT}`}>{tr("Total")}</span></span>
    </div>
  );
}

function Row({ tone, icon, label, paise, dot }: { tone: Tone; icon: ReactNode; label: string; paise: number; dot?: string }) {
  return (
    <div className="flex items-center gap-3.5 border-b border-[#e9edf6] py-3 last:border-b-0">
      <Dot tone={tone} small>{icon}</Dot>
      <dt className={`flex min-w-0 flex-1 items-center gap-2 text-[15px] font-medium ${NAVY}`}>{label}{dot && <i aria-hidden className="size-2.5 flex-none rounded-full" style={{ background: dot }} />}</dt>
      <dd className={`m-0 text-base font-bold tabular-nums ${NAVY}`}>{formatPaise(paise)}</dd>
    </div>
  );
}

/** One thing to do, with the page where it is done. */
function Todo({ href, text, value }: { href: string; text: string; value: string }) {
  return <Link href={href} className={`flex min-h-14 items-center justify-between gap-3 border-b border-[#e9edf6] py-2 no-underline last:border-b-0 hover:underline ${NAVY} ${FOCUS}`}><span className="min-w-0 text-[15px] font-medium">{text}</span><span className="flex flex-none items-center gap-2 text-base font-bold tabular-nums">{value}<ArrowIcon className="size-4 rotate-90" /></span></Link>;
}

export default function Dashboard() {
  const tr = useT();
  const { data: me } = useMe();
  const can = useCan();
  const counter = can("jobs.view_all");
  const isMech = !counter && can("jobs.view_own");
  const seesMoney = can("money.view") && !isMech;
  const { data: d, error, isLoading } = useQuery({ queryKey: ["today", "summary"], queryFn: api.todaySummary, refetchInterval: 60_000 });
  // The comparison is extra: when it cannot be loaded the page still shows today's numbers, without "vs yesterday".
  const wantsTrend = counter || seesMoney;
  const day = useQuery({ queryKey: ["today", "trend", "day"], queryFn: () => api.todayTrend("day"), enabled: wantsTrend, retry: false, refetchInterval: 120_000 });

  if (isLoading) return <Loading />;
  if (!d) return <ErrorNote error={error} />;

  const trend: TodayTrend | undefined = day.data;
  const open = (d.jobs ?? []).filter((j) => j.status !== "cancelled" && j.status !== "delivered");
  const waiting = open.filter((j) => j.status === "estimate_sent").length;
  const ready = open.filter((j) => j.status === "ready").length;
  const stages = stageCounts(open);
  const money = seesMoney ? d.money : undefined;
  const collected = change(money?.collectedPaise, trend?.money?.previousPaise);
  const start = trend?.startOfDay;
  const diff = (now: number, before: number | undefined) => before === undefined ? undefined : <Versus tr={tr} c={change(now, before)} count={now - before} />;

  const today: Money | undefined = money && { ...money, otherPaise: Math.max(0, money.collectedPaise - money.upiPaise - money.cashPaise) };
  const cashLink = can(["cash.close", "money.view"]);
  // Money work that is waiting. An accountant already has these as cards.
  const todo: ReactNode[] = [];
  if (counter && d.payments?.length) todo.push(<Todo key="upi" href="/app/bills" text={tr("UPI to confirm")} value={String(d.payments.length)} />);
  if (counter && d.udhaar && d.udhaar.totalPaise > 0) todo.push(<Todo key="dues" href="/app/udhaar" text={tr("Dues to collect")} value={formatPaise(d.udhaar.totalPaise)} />);
  if (counter && d.partAsks?.length) todo.push(<Todo key="parts" href={d.partAsks.length === 1 ? `/app/jobs/${d.partAsks[0].jobId}` : "/app/jobs?stage=work"} text={tr("Parts asked for")} value={String(d.partAsks.length)} />);
  const name = firstName(me?.user?.name);
  const big = "size-6 md:size-7", art = "size-24";

  const cards: ReactNode[] = [];
  if (counter) cards.push(
    <Stat key="in" tone="blue" icon={<CarIcon className={big} />} art={<CarIcon className={art} />} label={tr("Cars in garage")} value={String(open.length)} href="/app/jobs" note={diff(open.length, start?.open)} />,
    <Stat key="wait" tone="orange" icon={<HourglassIcon className={big} />} art={<ClockIcon className={art} />} label={tr("Waiting for approval")} value={String(waiting)} href="/app/jobs?status=estimate_sent" note={diff(waiting, start?.waiting)} />,
    <Stat key="ready" tone="green" icon={<TickIcon className={big} />} art={<CarIcon className={art} />} label={tr("Ready for pickup")} value={String(ready)} href="/app/jobs?status=ready" note={diff(ready, start?.ready)} />,
  );
  if (isMech) cards.push(
    <Stat key="mine" tone="blue" icon={<CarIcon className={big} />} art={<CarIcon className={art} />} label={tr("My jobs today")} value={String(open.length)} href="/app/jobs" />,
    <Stat key="parts" tone="orange" icon={<BoxIcon className={big} />} art={<BoxIcon className={art} />} label={tr("Parts I asked for")} value={String(d.partAsks?.length ?? 0)} href="/app/jobs" />,
    <Stat key="done" tone="green" icon={<TickIcon className={big} />} art={<BarsIcon className={art} />} label={tr("Done this week")} value={String(d.doneThisWeek ?? 0)} href="/app/jobs" />,
  );
  if (money) cards.push(<Stat key="money" tone="purple" icon={<RupeeIcon className={big} />} art={<BarsIcon className={art} />} label={tr("Collected today")} value={formatPaise(money.collectedPaise)} href="/app/cash" note={<Versus tr={tr} c={collected} />} />);
  // No cars for this role (an accountant): the money work of the day takes their place.
  if (!counter && !isMech) {
    if (d.payments) cards.push(<Stat key="upi" tone="orange" icon={<HourglassIcon className={big} />} art={<UpiIcon className={art} />} label={tr("UPI to confirm")} value={String(d.payments.length)} href="/app/bills" />);
    if (d.udhaar) cards.push(<Stat key="dues" tone="blue" icon={<WalletIcon className={big} />} art={<WalletIcon className={art} />} label={tr("Dues outstanding")} value={formatPaise(d.udhaar.totalPaise)} href="/app/udhaar" />);
    if (d.bills) cards.push(<Stat key="bills" tone="green" icon={<BillIcon className={big} />} art={<BillIcon className={art} />} label={tr("Bills today")} value={String(d.bills.todayCount)} href="/app/bills" />);
  }

  const STAGE_LOOK: { tone: Tone; icon: ReactNode }[] = [
    { tone: "green", icon: <TickIcon className="size-6" /> }, { tone: "blue", icon: <SpannerIcon className="size-6" /> },
    { tone: "purple", icon: <RupeeIcon className="size-6" /> }, { tone: "orange", icon: <CarIcon className="size-6" /> },
  ];

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className={`m-0 text-[26px] font-extrabold leading-tight tracking-tight md:text-[32px] ${NAVY}`}>{tr(greeting())}{name ? `, ${name}` : ""} <span aria-hidden>👋</span></h1>
          <p className={`m-0 mt-1 text-[15px] md:text-base ${SOFT}`}>{isMech ? tr("Here's your work for today") : tr("Here's what's happening at your garage today")}</p>
        </div>
        {can("jobs.create") && <Link href="/app/jobs/new" className={`inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-[#0d1430] px-6 text-base font-semibold text-white no-underline hover:bg-[#1b2550] sm:w-auto ${FOCUS}`}><CarIcon className="size-5" />{tr("Check-in vehicle")}</Link>}
      </header>
      <ErrorNote error={error} />

      {cards.length > 0 && <section aria-label={tr("Dashboard")} className={`grid grid-cols-2 gap-3 md:gap-4 ${cards.length >= 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"}`}>{cards}</section>}

      {(today || todo.length > 0) && (
        <div className={`grid gap-4 md:gap-5 ${today && todo.length > 0 ? "xl:grid-cols-[minmax(0,2fr)_minmax(0,1.15fr)]" : ""}`}>
          {today && (
            <section className={`${CARD} p-4 md:p-6`}>
              <Head icon={<BarsIcon className="size-5" />} title={tr("Money today")} right={cashLink && <Link href="/app/cash" className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold no-underline hover:underline ${NAVY} ${FOCUS}`}>{tr("Open Daily hisab")}<ArrowIcon className="size-4 rotate-90" /></Link>} />
              <div className="mt-4 flex flex-col gap-4 md:flex-row md:items-center md:gap-7">
                <Ring m={today} tr={tr} />
                <dl className="m-0 min-w-0 flex-1 md:border-l md:border-[#e4e9f4] md:pl-7">
                  <Row tone="green" icon={<UpiIcon className="size-5" />} label={tr("UPI received")} paise={today.upiPaise} dot={RING.upi} />
                  <Row tone="blue" icon={<CashIcon className="size-5" />} label={tr("Cash received")} paise={today.cashPaise} dot={RING.cash} />
                  {today.otherPaise > 0 && <Row tone="orange" icon={<BillIcon className="size-5" />} label={tr("Other")} paise={today.otherPaise} dot={RING.other} />}
                  {today.expensesPaise !== undefined && <Row tone="red" icon={<MinusIcon className="size-5" />} label={tr("Expenses paid")} paise={today.expensesPaise} />}
                  {money?.drawerPaise !== undefined && <Row tone="purple" icon={<WalletIcon className="size-5" />} label={tr("Cash in drawer")} paise={money.drawerPaise} />}
                </dl>
              </div>
            </section>
          )}
          {todo.length > 0 && <section className={`${CARD} p-4 md:p-6`}><Head icon={<ClockIcon className="size-5" />} title={tr("Waiting for you")} /><div className="mt-2 flex flex-col">{todo}</div></section>}
        </div>
      )}

      {/* Owner 2026-12-27: the cars block is the last thing on the page, below the money. */}
      {(counter || isMech) && (
        <section className={`${CARD} p-4 md:p-6`}>
          <Head icon={<CarIcon className="size-6" />} title={isMech ? tr("My cars") : tr("Cars in the garage")} right={<Link href="/app/jobs" className={`inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold no-underline hover:underline ${NAVY} ${FOCUS}`}>{tr("View all jobs")}<ArrowIcon className="size-4 rotate-90" /></Link>} />
          <ol className="m-0 mt-3 grid list-none grid-cols-2 gap-3 p-0 lg:flex lg:items-center lg:gap-2">
            {STAGES.map((s, i) => (
              <li key={s} className="flex min-w-0 items-center gap-2 lg:flex-1">
                {i > 0 && <NextIcon className="hidden size-5 flex-none text-[#8a96b3] lg:block" />}
                <Link href={`/app/jobs?stage=${STAGE_KEYS[i]}`} className={`flex min-w-0 flex-1 items-center gap-3 rounded-2xl border bg-gradient-to-br p-3 no-underline hover:shadow-md md:gap-4 md:p-4 lg:rounded-full ${TONE[STAGE_LOOK[i].tone].box} ${FOCUS}`}>
                  <Dot tone={STAGE_LOOK[i].tone} small>{STAGE_LOOK[i].icon}</Dot>
                  <span className="flex min-w-0 flex-col"><span className={`text-sm font-semibold leading-snug ${NAVY}`}>{tr(s)}</span><b className={`text-2xl leading-tight tabular-nums ${NAVY}`}>{stages[i]}</b><i aria-hidden className={`mt-1 h-[3px] w-8 rounded-full ${TONE[STAGE_LOOK[i].tone].line}`} /></span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
