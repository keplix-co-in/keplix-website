import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Cash from "@/app/app/cash/page";
import { api, type CashDay } from "@/lib/api";
import { closingNote, missedDay, takings } from "@/lib/hisab";
import { shiftDay, todayIST } from "@/lib/dates";
import { STAGES, STAGE_KEYS, stageCounts, stageFromKey } from "@/lib/stages";

const who = vi.hoisted(() => ({ perms: null as string[] | null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/cash", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useMe", async (orig) => ({
  ...(await orig<typeof import("@/hooks/useMe")>()),
  useCan: () => (p: string | string[]) => !who.perms || [p].flat().some((x) => who.perms!.includes(x)),
  useIsOwner: () => !who.perms,
  useMe: () => ({ data: { garage: { name: "Test" }, role: { key: "owner", name: "Owner" }, user: { name: "Asha" }, permissions: [] } }),
}));

const today = todayIST();
const make = (over: object = {}) => ({
  date: today, openingPaise: 100000, cashInPaise: 50000, cashOutPaise: 20000, depositPaise: 30000, adjustPaise: 0, adjustments: [], expectedPaise: 100000, closing: null, expenses: [], deposits: [],
  summary: { collectedPaise: 120000, upiPaise: 60000, upiCount: 1, cashCount: 1, billedPaise: 150000, billCount: 2, udhaarAddedPaise: 30000, expensesPaise: 20000, pendingUtrCount: 1 },
  recent: [{ date: shiftDay(today, -3), collectedPaise: 0, differencePaise: 0, note: null, closedByName: null }],
  movements: [{ at: `${today}T05:00:00Z`, type: "payment_in", id: "m1", label: "Bill #7", amountPaise: 50000 }], ...over,
}) as unknown as CashDay;
const open = async (d = make()) => {
  vi.spyOn(api, "cashDay").mockResolvedValue(d);
  vi.spyOn(api, "expenseRequests").mockResolvedValue([] as never);
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Cash /></QueryClientProvider>);
  await screen.findByText("Should be in the drawer");
};
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const closeBtn = () => screen.getByRole("button", { name: "Close day" });

beforeEach(() => { who.perms = null; vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline")))); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("hisab sums", () => {
  it("splits the takings, with card and bank as the rest", () => {
    expect(takings(make())).toEqual({ totalPaise: 120000, cashPaise: 50000, upiPaise: 60000, otherPaise: 10000 });
    expect(takings(make({ summary: undefined }))).toBeNull();
  });
  it("names a missed day only for a garage that closes its days", () => {
    expect(missedDay(make())).toBe(shiftDay(today, -1));
    expect(missedDay(make({ recent: [] }))).toBeNull();
    expect(missedDay(make({ recent: [{ date: shiftDay(today, -1) }] }))).toBeNull();
  });
  it("adds a UPI difference to the note and nothing when it matches or was not checked", () => {
    const w = (n: number) => `UPI ${n}`;
    expect(closingNote(" slip ", { kepPaise: 100, bankPaise: 70 }, w)).toBe("slip · UPI -30");
    expect(closingNote("", { kepPaise: 100, bankPaise: 100 }, w)).toBe("");
    expect(closingNote("", { kepPaise: 100, bankPaise: null }, w)).toBe("");
  });
  it("moves over month and year ends", () => { expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01"); expect(shiftDay("2027-03-01", -1)).toBe("2027-02-28"); });
});

describe("stages", () => {
  it("has one link key per stage and ignores unknown ones", () => {
    expect(STAGE_KEYS.map(stageFromKey)).toEqual([...STAGES]);
    expect(stageFromKey(null)).toBeNull(); expect(stageFromKey("nope")).toBeNull();
  });
  it("counts every open car exactly once", () => {
    const jobs = ["received", "in_progress", "in_progress", "ready"].map((status) => ({ status })) as never;
    expect(stageCounts(jobs).reduce((a, b) => a + b, 0)).toBe(4);
  });
});

describe("Daily hisab page", () => {
  it("shows cash sent to the bank, so the sum adds up, and links to bills and dues", async () => {
    await open();
    expect(screen.getByText("Sent to bank")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open bills" })).toHaveAttribute("href", "/app/bills");
    expect(screen.getByRole("link", { name: /Still to come from these bills/ })).toHaveAttribute("href", "/app/udhaar");
  });
  it("asks before closing and saves the count with the reason and the UPI difference", async () => {
    const close = vi.spyOn(api, "closeCash").mockResolvedValue({} as never);
    await open();
    type("Cash you counted (₹)", "900");
    expect(closeBtn()).toBeDisabled();
    type("UPI in your bank app (₹), if you want to check", "500");
    expect(closeBtn()).toBeDisabled(); // a UPI difference is not a reason for missing cash
    type("Why?", "gave change");
    fireEvent.click(closeBtn());
    expect(close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, close the day" }));
    await waitFor(() => expect(close).toHaveBeenCalledWith({ date: today, countedPaise: 90000, note: "gave change · UPI in bank is ₹100 less" }));
  });
  it("going back from the question keeps the count and saves nothing", async () => {
    const close = vi.spyOn(api, "closeCash");
    await open();
    type("Cash you counted (₹)", "1000");
    fireEvent.click(closeBtn()); fireEvent.click(screen.getByRole("button", { name: "Go back" }));
    expect(screen.getByLabelText("Cash you counted (₹)")).toHaveValue("1000");
    expect(close).not.toHaveBeenCalled();
  });
  it("opens the missed day from the notice, and loads the cash book only when opened", async () => {
    const book = vi.spyOn(api, "cashBook").mockResolvedValue({ days: [], deposits: [], openingPaise: 0 } as never);
    await open();
    expect(book).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Open that day" }));
    expect(screen.getByLabelText("Day")).toHaveValue(shiftDay(today, -1));
    fireEvent.click(screen.getByRole("button", { name: /^Cash book/ }));
    await waitFor(() => expect(book).toHaveBeenCalled());
  });
  it("lets someone who may only look see the sum, without a way to close", async () => {
    who.perms = ["money.view"];
    await open();
    expect(screen.getByText("Not closed yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close day" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Open bills" })).not.toBeInTheDocument();
  });
});
