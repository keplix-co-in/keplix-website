import { existsSync } from "node:fs";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EstimateDemo } from "@/components/site/EstimateDemo";
import { SiteFrame } from "@/components/site/Frame";
import { Home } from "@/components/site/Home";
import { Rooms } from "@/components/site/Rooms";
import { LAPTOP_ONLY, ROOMS } from "@/components/site/screens";
import { alwaysOpen } from "@/lib/launch";
import { WHATSAPP_DEALERSHIP, WHATSAPP_HELLO, withGst } from "@/lib/site";

vi.mock("@/lib/session", () => ({ getToken: async () => null }));
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const text = (el: Element | null) => el?.textContent ?? "";

describe("the real screens", () => {
  it("has 66 screens, each with its pictures, and they load before the opening", () => {
    const all = ROOMS.flatMap((r) => r.screens);
    expect(all).toHaveLength(66);
    expect(new Set(all.map((s) => s.key)).size).toBe(66);
    for (const s of all) {
      expect(existsSync(`public/screens/${s.key}-d.webp`), s.key).toBe(true);
      if (s.key !== LAPTOP_ONLY) expect(existsSync(`public/screens/${s.key}-p.webp`), s.key).toBe(true);
      expect(alwaysOpen(`/screens/${s.key}-d.webp`)).toBe(true);
    }
  });
  it("a tap on a room shows that room", () => {
    const { container } = render(<Rooms />);
    const building = within(screen.getByRole("group", { name: "Rooms of the garage" }));
    for (const r of ROOMS) {
      fireEvent.click(building.getByRole("button", { name: new RegExp(r.name) }));
      expect(screen.getByRole("heading", { level: 3 }).textContent).toBe(r.title);
      expect(within(screen.getByRole("group", { name: `Screens in ${r.name}` })).getAllByRole("button")).toHaveLength(r.screens.length);
      expect(container.querySelector("img")!.getAttribute("src")).toBe(`/screens/${r.screens[0].key}-d.webp`);
      expect(building.getAllByRole("button", { pressed: true })).toHaveLength(1);
    }
  });
  it("the arrows go through all of them and come back to the first", () => {
    const { container } = render(<Rooms />);
    const src = () => container.querySelector("img")!.getAttribute("src")!;
    const first = src(), seen = new Set<string>();
    // Found once: looking it up by role on all 66 clicks is slow enough to time out on a busy computer.
    const next = screen.getByRole("button", { name: "Next screen" });
    for (let i = 0; i < 66; i++) { seen.add(src()); fireEvent.click(next); }
    expect(seen.size).toBe(66);
    expect(src()).toBe(first);
    fireEvent.click(screen.getByRole("button", { name: "Previous screen" }));
    expect(src()).toBe(`/screens/${ROOMS.at(-1)!.screens.at(-1)!.key}-d.webp`);
  });
  it("a sideways swipe changes the screen, a scroll does not", () => {
    const { container } = render(<Rooms />);
    const fig = container.querySelector("figure")!, src = () => container.querySelector("img")!.getAttribute("src");
    const move = (x: number, y: number) => { fireEvent.touchStart(fig, { touches: [{ clientX: 200, clientY: 200 }] }); fireEvent.touchEnd(fig, { changedTouches: [{ clientX: 200 + x, clientY: 200 + y }] }); };
    const first = src();
    move(-60, 90); expect(src()).toBe(first);
    move(-90, 10); expect(src()).not.toBe(first);
    move(90, 10); expect(src()).toBe(first);
  });
});

it("the sample estimate adds up, and a change takes the approval back", () => {
  const { container } = render(<EstimateDemo />);
  const total = () => text(container.querySelector(".sum.t"));
  expect(total()).toBe("Total₹3,304");
  fireEvent.click(screen.getByRole("button", { name: "Approve this work" }));
  expect(screen.getByText("Approved")).toBeTruthy();
  expect(container.querySelector(".steps.ok")).toBeTruthy();
  fireEvent.click(screen.getByRole("checkbox", { name: /Wiper blades/ }));
  expect(total()).toBe("Total₹3,835");
  expect(screen.queryByText("Approved")).toBeNull();
  for (const box of screen.getAllByRole("checkbox")) fireEvent.click(box);
  expect(total()).toBe("Total₹0");
  expect((screen.getByRole("button", { name: "Approve this work" }) as HTMLButtonElement).disabled).toBe(true);
});

it("shows one card for each of the five logins, and the price with GST", () => {
  const { container } = render(<Home />);
  expect([...container.querySelectorAll("#roles h3")].map(text)).toEqual(["Owner", "Manager", "Mechanic", "Receptionist", "CA / Accountant"]);
  expect([withGst(999), withGst(2499)]).toEqual(["1,178.82", "2,948.82"]);
  expect(text(container.querySelector("#plans"))).toContain("₹1,178.82 with 18% GST");
});

describe("WhatsApp", () => {
  const NUMBER = "+91 90000 00000";
  it("no number: no WhatsApp button anywhere, and the dealership button writes an email", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "");
    const { container } = render(<Home />);
    expect(container.querySelector(".b-wa, .fl, [href*='wa.me']")).toBeNull();
    expect(screen.getByRole("link", { name: "Tell Me When It Opens" }).getAttribute("href")).toMatch(/^mailto:/);
  });
  it("puts the footer email and phone on separate lines", () => {
    const { container } = render(<SiteFrame home>{null}</SiteFrame>);
    const [mail, tel] = ["mailto:", "tel:"].map((k) => container.querySelector(`footer a[href^="${k}"]`)!);
    expect(mail.parentElement!.children).toHaveLength(1);
    expect(tel.parentElement!.children).toHaveLength(1);
  });
  it("uses the company number when no other is set", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", undefined);
    const { container } = render(<Home />);
    const all = [...container.querySelectorAll<HTMLAnchorElement>(".b-wa, .fl")];
    expect(all).toHaveLength(3);
    for (const a of all) expect(new URL(a.href).pathname).toBe("/919354080492");
  });
  it("opens a chat with the message already written", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", NUMBER);
    render(<Home />);
    const url = (a: HTMLElement) => new URL((a as HTMLAnchorElement).href);
    const demos = screen.getAllByRole("link", { name: "Chat on WhatsApp for a 5-Min Demo" });
    expect(demos).toHaveLength(2);
    for (const a of demos) { expect(url(a).pathname).toBe("/919000000000"); expect(url(a).searchParams.get("text")).toBe(WHATSAPP_HELLO); }
    expect(url(screen.getByRole("link", { name: "Tell Me When It Opens" })).searchParams.get("text")).toBe(WHATSAPP_DEALERSHIP);
  });
  it("the floating button comes when the hero button is gone, and leaves at the last one", () => {
    vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", NUMBER);
    let tell: (e: { target: Element; isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal("IntersectionObserver", class { constructor(f: typeof tell) { tell = f; } observe() {} disconnect() {} });
    const { container } = render(<Home />);
    const [hero, last] = container.querySelectorAll(".b-wa"), float = container.querySelector<HTMLElement>(".fl")!;
    const heroBottom = (bottom: number) => { hero.getBoundingClientRect = () => ({ bottom, left: 0 }) as DOMRect; };
    expect(float.hidden).toBe(true);
    heroBottom(900); act(() => tell([{ target: hero, isIntersecting: false }])); // still below the screen
    expect(float.hidden).toBe(true);
    heroBottom(-20); act(() => tell([{ target: hero, isIntersecting: false }]));
    expect(float.hidden).toBe(false);
    act(() => tell([{ target: last, isIntersecting: true }]));
    expect(float.hidden).toBe(true);
  });
});
