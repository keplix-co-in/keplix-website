import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { team2 } from "@/lib/team2";
import { HI } from "@/lib/hi";
import JobsPage from "@/app/app/jobs/page";
import Payroll from "@/app/app/payroll/page";
import BillsPage from "@/app/app/bills/page";
import UdhaarPage from "@/app/app/udhaar/page";

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), useRouter: () => ({ push: vi.fn() }), usePathname: () => "/app" }));
vi.mock("@/components/phone", async (orig) => ({ ...(await orig<object>()), PhoneSplit: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/hooks/useLocked", () => ({ useLocked: () => false }));
vi.mock("@/components/finance/StaffAdvance", () => ({ StaffAdvance: () => null }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => () => true, useMe: () => ({ data: { garage: { name: "Test" }, role: { key: "owner", name: "Owner" }, user: { name: "Asha" } } }) }));
const show = (el: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{el}</QueryClientProvider>);
const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

describe("Jobs board columns", () => {
  const ready = Array.from({ length: 10 }, (_, i) => ({ id: `r${i}`, number: 100 + i, status: "ready", complaint: "x", vehicle: { plate: `HR26AA00${10 + i}` }, createdAt: ago(i + 1) }));
  const gone = { id: "d1", number: 90, status: "delivered", complaint: "x", vehicle: { plate: "DL01ZZ9999" }, createdAt: ago(30), deliveredAt: ago(0) };
  it("counts every car, puts the longest wait first, folds the rest and the delivered ones", async () => {
    vi.spyOn(api, "jobs").mockResolvedValue([gone, ...ready] as never);
    show(<JobsPage />);
    const more = await screen.findByRole("button", { name: "Show 2 more" });
    const col = more.closest("section")!;
    const nos = () => within(col).queryAllByRole("link").map((a) => a.getAttribute("href")!.split("/")[3]);
    expect(nos()).toEqual(["r9", "r8", "r7", "r6", "r5", "r4", "r3", "r2"]);
    fireEvent.click(more);
    expect(nos()).toHaveLength(10);
    const done = screen.getByRole("button", { name: /Delivered: 1/ });
    expect(screen.queryByText("DL01ZZ9999")).toBeNull();
    fireEvent.click(done);
    expect(done.closest("section")!.querySelector('a[href*="/d1"]')).toBeTruthy();
    expect(screen.getByText("11 jobs")).toBeTruthy();
  });
});

describe("Salary sheet with nothing to hand over", () => {
  const base = { phone: null, role: "Mechanic", type: "daily", ratePaise: 100000, incentivePaise: 0, netPaise: 0, paid: null };
  it("no button when nothing was earned; a salary eaten by the advance is closed, not paid", async () => {
    vi.spyOn(team2, "sheet").mockResolvedValue({ month: "2026-12", workingDays: 27, totals: { netPaise: 0, paidPaise: 0, duePaise: 0, paidCount: 0, advancesCutPaise: 100000, laterAdvancesPaise: 0 }, rows: [
      { ...base, membershipId: "a", name: "Ravi", days: 0, payPaise: 0, advancePaise: 0, carriedPaise: 0, nothingToPay: true },
      { ...base, membershipId: "b", name: "Imran", days: 1, payPaise: 100000, advancePaise: 100000, carriedPaise: 200000, nothingToPay: false }] } as never);
    show(<Payroll />);
    expect(await screen.findByText("Nothing to pay")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Mark paid by/ })).toBeNull();
    expect(screen.getByText("1 still to pay")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close, advance covers it" }));
    const box = screen.getByRole("alertdialog");
    expect(box.textContent).toMatch(/nothing to pay.*₹2,000.*next salary/);
    expect(box.textContent).not.toContain("Expenses");
    expect(within(box).getByRole("button", { name: "Yes, close it" })).toBeTruthy();
  });
});

describe("Salary sheet", () => {
  const row = { membershipId: "m2", name: "Imran Khan", phone: "9876543210", role: "Mechanic", type: "monthly", days: 25, ratePaise: 2500000, payPaise: 2500000, incentivePaise: 0, advancePaise: 200000, netPaise: 2300000, paid: null };
  const sheet = { month: "2026-12", workingDays: 27, rows: [row], totals: { netPaise: 2300000, paidPaise: 0, duePaise: 2300000, paidCount: 0, advancesCutPaise: 200000, laterAdvancesPaise: 0 } };
  it("asks before marking paid; going back saves nothing; the payslip opens on the person's number", async () => {
    vi.spyOn(team2, "sheet").mockResolvedValue(sheet as never);
    const pay = vi.spyOn(team2, "pay").mockResolvedValue({ ok: true } as never);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    show(<Payroll />);
    fireEvent.click(await screen.findByRole("button", { name: "Mark paid by UPI" }));
    const box = screen.getByRole("alertdialog", { name: "Are you sure?" });
    expect(box.textContent).toMatch(/₹23,000.*Imran Khan.*UPI/);
    fireEvent.click(within(box).getByRole("button", { name: "Go back" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(pay).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Mark paid by UPI" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, mark paid" }));
    await waitFor(() => expect(pay).toHaveBeenCalledTimes(1));
    expect(pay.mock.calls[0]![0]).toBe("m2"); expect(pay.mock.calls[0]![2]).toBe("upi");
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Share payslip" }));
    expect(String(open.mock.calls[0]![0])).toContain("wa.me/919876543210");
  });
});

describe("Bills page", () => {
  const b = (id: string, c: string, phone: string) => ({ id, number: 1, status: "issued", totalPaise: 100, paidPaise: 0, balancePaise: 100, issuedAt: ago(1), customer: { id: c, name: "Amit", phone } });
  it("keeps two customers with the same name apart and asks the server for the chosen tab", async () => {
    const page = vi.spyOn(api, "billsPage").mockResolvedValue({ bills: [b("b1", "c1", "9000000001"), b("b2", "c2", "9000000002")], nextCursor: null } as never);
    vi.spyOn(api, "billCounts").mockResolvedValue({ all: 2, paid: 0, part: 0, udhaar: 2, cancelled: 0 });
    vi.spyOn(api, "billsSummary").mockResolvedValue({} as never);
    show(<BillsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "By customer" }));
    expect((await screen.findAllByRole("region", { name: "Amit" }))).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: /^Dues/ }));
    await waitFor(() => expect(page.mock.calls.some((c) => c[0]?.tab === "udhaar")).toBe(true));
  });
});

it("Dues shows three names per age box and counts the rest", async () => {
  const box = (key: string, names: string[]) => ({ key, label: key, totalPaise: names.length * 100, names });
  vi.spyOn(api, "udhaarPage").mockResolvedValue({ customers: [], totalPaise: 800, buckets: [box("a", ["A1", "A2", "A3", "A4", "A5"]), box("b", ["B1", "B2", "B3"]), box("c", []), box("d", [])], settings: {}, oldest: null } as never);
  show(<UdhaarPage />);
  expect(await screen.findByText("A1, A2, A3 and 2 more")).toBeTruthy();
  expect(screen.getByText("B1, B2, B3")).toBeTruthy();
});

it("every new line has Hindi", () => {
  for (const k of ["Show {n} more", "Show less", "and {n} more", "Delivered: {n}", "1 job", "Yes, mark paid", "When to remind", "After 4 reminders", "Show it how many days before?", "Mark {a} as paid to {b} by {c} for {d}?"]) expect(HI[k], k).toBeTruthy();
});
