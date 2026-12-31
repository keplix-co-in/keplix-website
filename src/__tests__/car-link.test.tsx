import { readFileSync } from "node:fs";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { carLinkText, SendCarLink } from "@/components/jobflow/SendCarLink";
import { duesReminder } from "@/lib/moneyUi";
import { setLang } from "@/lib/i18n";
import { READ_TIMEOUT_MS, request, WRITE_TIMEOUT_MS } from "@/lib/api";
import { smallPhoto } from "@/components/steps";
import { JobPhoto } from "@/components/work/JobPhoto";
import StatusPage from "@/app/s/[token]/page";
import Ledger from "@/app/app/udhaar/[id]/page";

vi.mock("next/link", () => ({ default: ({ children, href, className }: { children: React.ReactNode; href: string; className?: string }) => <a href={href} className={className}>{children}</a> }));
afterEach(() => { act(() => setLang("en")); vi.useRealTimers(); vi.restoreAllMocks(); });

const URL_ = "https://keplix.co.in/s/tok";
const link: [RegExp, unknown][] = [[/\/crm\/links\/status\/j1$/, { url: URL_ }]];
const props = { jobId: "j1", status: "in_progress", hasBill: false, plate: "HR26EB1092", garage: "Sharma Auto Works" };

describe("the link button on a job", () => {
  const send = async (phone?: string) => {
    const w = { location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockReturnValue(w as unknown as Window);
    renderAs(<SendCarLink {...props} phone={phone} />, [], { data: link });
    fireEvent.click(screen.getByRole("button", { name: "Send on WhatsApp" }));
    await waitFor(() => expect(w.location.href).not.toBe(""));
    return decodeURIComponent(w.location.href);
  };
  it("opens the customer's chat with the link in it", async () => {
    const to = await send("9811022457");
    expect(to).toContain("wa.me/919811022457");
    expect(to).toContain(URL_);
  });
  it("a role that cannot see the number still sends: WhatsApp asks who to send it to", async () => {
    const to = await send();
    expect(to).toMatch(/wa\.me\/\?text=/);
    expect(to).toContain(URL_);
  });
  it("closes the empty window and says so when the link cannot be made", async () => {
    const w = { location: { href: "" }, close: vi.fn() };
    vi.spyOn(window, "open").mockReturnValue(w as unknown as Window);
    renderAs(<SendCarLink {...props} />, [], { fail: [[/links\/status/, 404, { code: "NOT_FOUND", message: "Job not found" }]] });
    fireEvent.click(screen.getByRole("button", { name: "Send on WhatsApp" }));
    await waitFor(() => expect(w.close).toHaveBeenCalled());
    expect(await screen.findByText(/Job not found/)).toBeInTheDocument();
  });
  it("shows the link to copy by hand when the phone refuses to copy", async () => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: undefined });
    renderAs(<SendCarLink {...props} />, [], { data: link });
    fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(await screen.findByDisplayValue(URL_)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
  it("is not there for a cancelled job", () => {
    renderAs(<SendCarLink {...props} status="cancelled" />, []);
    expect(screen.queryByRole("button")).toBeNull();
  });
  it("messages stay in English and always carry the link", () => {
    act(() => setLang("hi"));
    for (const status of ["received", "ready", "delivered"]) for (const hasBill of [true, false]) {
      const t = carLinkText({ status, hasBill, plate: "HR26EB1092", garage: "G", url: URL_ });
      expect(t).toContain(URL_); expect(t).not.toMatch(/[\u0900-\u097f]/);
    }
    expect(carLinkText({ ...props, status: "ready", hasBill: true, url: URL_ })).toContain("ready at Sharma Auto Works. See your bill and pay here");
  });
});

describe("the customer's page for the car", () => {
  const data = (over: object) => ({ garage: { name: "Sharma Auto Works", city: "Gurugram", address: null, phone: "9810000000" }, job: { number: 7, status: "in_progress", promisedAt: null }, vehicle: { plate: "HR26EB1092", make: "Hyundai", model: "Creta" }, mechanic: null, steps: [{ label: "Received", state: "now", time: null }], ...over });
  const open = async (over: object) => { const params = Promise.resolve({ token: "tok" }); await act(async () => { renderAs(<StatusPage params={params} />, [], { data: [[/public\/status/, data(over)]] }); }); await screen.findByRole("heading", { level: 1 }); };
  it("leads to the waiting estimate", async () => {
    await open({ estimateToken: "est1", bill: null });
    expect(screen.getByRole("link", { name: "See and approve the estimate" }).getAttribute("href")).toBe("/e/est1");
    expect(screen.queryByText(/the bill/)).toBeNull();
  });
  it("leads to the bill: pay while money is due, only see it after", async () => {
    await open({ estimateToken: null, bill: { url: "https://keplix.co.in/p/b?sig=x", due: true } });
    expect(screen.getByRole("link", { name: "See and pay the bill" }).getAttribute("href")).toBe("https://keplix.co.in/p/b?sig=x");
  });
  it("a paid bill has no pay wording", async () => {
    await open({ estimateToken: null, bill: { url: "https://keplix.co.in/p/b?sig=x", due: false } });
    expect(screen.getByRole("link", { name: "See the bill" })).toBeInTheDocument();
    expect(screen.queryByText("See and pay the bill")).toBeNull();
  });
  it("an older server without these fields still works", async () => {
    await open({});
    expect(screen.queryByText(/estimate$|the bill/)).toBeNull();
  });
  it("opens in English, turns to Hindi and back with one button", async () => {
    await open({ estimateToken: "est1" });
    fireEvent.click(screen.getByRole("button", { name: "हिंदी में देखें" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("आपकी Hyundai Creta पर काम चल रहा है");
    expect(screen.getByRole("link", { name: "अनुमान देखें और मंज़ूर करें" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View in English" }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Your Hyundai Creta is being worked on");
  });
});

describe("dues", () => {
  const ledger = { customer: { id: "c1", name: "Asha", phone: "9810012345" }, vehicle: null, balancePaise: 118000, openBillIds: ["b1"], ageDays: 3, limitPaise: 500000, limitUsedPct: 24, limitIsCustom: false, entries: [], reminders: [], promise: null };
  it("the reminder carries the customer's dues link", () => {
    expect(duesReminder("Asha", "G", 118000, "https://k/u/t")).toContain("https://k/u/t");
    expect(duesReminder("Asha", "G", 118000)).not.toContain("pay here");
  });
  it.each([[["udhaar.view"], false], [["udhaar.view", "udhaar.manage"], true]])("with %s the send buttons are there: %s", async (perms, there) => {
    const params = Promise.resolve({ id: "c1" });
    await act(async () => { renderAs(<Ledger params={params} />, perms, { data: [[/\/udhaar\/customers\/c1$/, { ...ledger, ...(there ? { link: "https://k/u/t" } : {}) }]] }); });
    await screen.findAllByText(/Asha/);
    const wa = Array.from(document.querySelectorAll('a[href*="wa.me"]'));
    expect(wa.length > 0).toBe(there);
    for (const a of wa) expect(decodeURIComponent(a.getAttribute("href")!)).toContain("https://k/u/t");
  });
});

describe("slow lines and photos", () => {
  const hang = () => vi.stubGlobal("fetch", vi.fn((_u: string, i: RequestInit) => new Promise((_r, no) => i.signal!.addEventListener("abort", () => no(new Error("aborted"))))));
  it.each([["GET", READ_TIMEOUT_MS, /taking too long. Check your connection/], ["PATCH", WRITE_TIMEOUT_MS, /could not confirm that this was saved/]])("%s gives up with a clear message", async (method, ms, msg) => {
    vi.useFakeTimers(); hang();
    const p = request("/x", { method, auth: false }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(ms - 1); await vi.advanceTimersByTimeAsync(2);
    expect(await p).toMatchObject({ code: "TIMEOUT", message: expect.stringMatching(msg) });
  });
  it("a caller can still cancel its own request", async () => {
    hang(); const c = new AbortController();
    const p = request("/x", { auth: false, signal: c.signal }).catch((e) => e); await Promise.resolve(); c.abort();
    expect(await p).toMatchObject({ code: "NETWORK" });
  });
  it("photos are WebP, or JPEG where the browser cannot write WebP", () => {
    const c = (webp: boolean) => ({ toDataURL: (t: string) => (t === "image/webp" && !webp ? "data:image/png;base64,A" : `data:${t};base64,A`) }) as unknown as HTMLCanvasElement;
    expect(smallPhoto(c(true))).toContain("image/webp"); expect(smallPhoto(c(false))).toContain("image/jpeg");
  });
  it("job photos load when scrolled to, but at once on a print page", () => {
    renderAs(<><JobPhoto src="data:a" alt="one" className="" /><JobPhoto eager src="data:b" alt="two" className="" /></>, []);
    expect(screen.getByAltText("one").getAttribute("loading")).toBe("lazy"); expect(screen.getByAltText("two").getAttribute("loading")).toBe("eager");
  });
});

describe("appointment reminder", () => {
  it("goes out in English, the same words on the screen and in WhatsApp", () => {
    const page = readFileSync("src/app/app/appointments/[id]/page.tsx", "utf8");
    expect(page).toMatch(/const remindText = `Namaste [^`]*`;/);
    expect(page.match(/const remindText = `[^`]*`/)![0]).not.toMatch(/tr\(|kal|hai/);
    expect(page).toMatch(/waLink\(a\.customer\.phone, remindText\)/);
  });
});
