import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { RecordPaymentPanel } from "@/components/finance/RecordPaymentPanel";
import { CashBookSection } from "@/components/finance/CashBookSection";
import Cash from "@/app/app/cash/page";
import NewBill from "@/app/app/bills/new/page";
import { api, type Bill } from "@/lib/api";
import { isMoneyPost } from "@/lib/idem";

// Money typed on the Finance screens must be saved once, exactly as typed, or not at all.
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/cash", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useMe", async (orig) => ({
  ...(await orig<typeof import("@/hooks/useMe")>()),
  useCan: () => () => true,
  useIsOwner: () => true,
  useMe: () => ({ data: { garage: { name: "Test", upiId: "g@upi", gstType: "unregistered" }, role: { key: "owner", name: "Owner" }, user: { name: "Asha" }, permissions: [] } }),
}));
const show = (ui: ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const bill = { id: "b1", number: 412, status: "issued", subtotalPaise: 380000, taxPaise: 0, totalPaise: 380000, paidPaise: 0, balancePaise: 380000, customer: { id: "c1", name: "Neha" }, issuedAt: "2026-12-09T10:00:00Z", payments: [] } as unknown as Bill;
const day = { date: "2026-12-25", openingPaise: 0, cashInPaise: 0, cashOutPaise: 0, expectedPaise: 0, closing: null, rows: [], payments: [], expenses: [], deposits: [] };

beforeEach(() => {
  localStorage.clear();
  // nothing may reach a real server: any call that is not faked below fails
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline"))));
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("Record payment", () => {
  it("does not take the cash again when the UPI part failed and the person presses save again", async () => {
    vi.spyOn(api, "utrCheck").mockResolvedValue({ used: false } as never);
    vi.spyOn(api, "confirmPayment").mockResolvedValue({} as never);
    let upiFails = true;
    const rec = vi.spyOn(api, "recordPayment").mockImplementation(async (_id, b) => { if (b.method === "upi" && upiFails) throw new Error("No internet"); return { id: b.method } as never; });
    const onClose = vi.fn();
    show(<RecordPaymentPanel bill={bill} onClose={onClose} />);
    type(screen.getByLabelText("Cash (₹)"), "1000"); type(screen.getByLabelText("UPI (₹)"), "500");
    type(await screen.findByLabelText(/UTR/), "123456789012");
    const save = () => screen.getByRole("button", { name: "Confirm payment" });
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(save());
    expect(await screen.findByText(/already saved/)).toBeInTheDocument();
    expect(screen.getByLabelText("Cash (₹)")).toHaveValue("");
    expect(screen.getByLabelText("UPI (₹)")).toHaveValue("500");
    upiFails = false;
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(save());
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(rec.mock.calls.filter((c) => c[1].method === "cash")).toHaveLength(1);
    expect(rec.mock.calls.filter((c) => c[1].method === "upi")).toHaveLength(2);
  });
  it("says an amount cannot be read and does not save the rest without it", async () => {
    show(<RecordPaymentPanel bill={bill} onClose={vi.fn()} />);
    type(screen.getByLabelText("Cash (₹)"), "1000"); type(screen.getByLabelText("Card (₹)"), "5oo");
    expect(await screen.findByText(/Type amounts as numbers/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm payment" })).toBeDisabled();
  });
});

describe("Daily hisab", () => {
  const open = async () => {
    vi.spyOn(api, "cashDay").mockResolvedValue(day as never);
    show(<Cash />);
    return screen.findByLabelText("Cash you counted (₹)");
  };
  it("never closes the day with a count it cannot read", async () => {
    const close = vi.spyOn(api, "closeCash").mockResolvedValue({} as never);
    type(await open(), "12oo");
    const b = screen.getByRole("button", { name: "Close day" });
    expect(b).toBeDisabled(); fireEvent.click(b);
    expect(close).not.toHaveBeenCalled();
    expect(screen.getByText(/Type the cash as a number/)).toBeInTheDocument();
  });
  it("clears the count when another day is picked", async () => {
    type(await open(), "1200");
    type(screen.getByLabelText("Day"), "2026-12-01");
    expect(await screen.findByLabelText("Cash you counted (₹)")).toHaveValue("");
  });
});

describe("Bank deposit", () => {
  it("is protected against a double save and refuses an unreadable amount", async () => {
    expect(isMoneyPost("POST", "/cash/deposits")).toBe(true);
    vi.spyOn(api, "cashBook").mockResolvedValue({ days: [], deposits: [], openingPaise: 0 } as never);
    show(<CashBookSection onPick={vi.fn()} />);
    fireEvent.click(await screen.findByRole("button", { name: "Add a deposit" }));
    type(screen.getByLabelText("Amount (₹)"), "5oo");
    expect(screen.getByRole("button", { name: "Save deposit" })).toBeDisabled();
    type(screen.getByLabelText("Amount (₹)"), "500");
    expect(screen.getByRole("button", { name: "Save deposit" })).toBeEnabled();
  });
});

describe("New bill", () => {
  const add = () => fireEvent.click(screen.getByRole("button", { name: /Add (a )?(line|item|row)/i }));
  const fill = (i: number, name: string, rate: string, qty = "1") => {
    type(screen.getAllByLabelText(/^(Item|Item name|Description)$/)[i]!, name); type(screen.getAllByLabelText("Rate")[i]!, rate); type(screen.getAllByLabelText("Quantity")[i]!, qty);
  };
  const create = () => screen.getByRole("button", { name: "Create bill" });
  it("does not drop a line whose price cannot be read", () => {
    show(<NewBill />); fill(0, "Oil", "400"); expect(create()).toBeEnabled();
    add(); expect(create()).toBeEnabled(); // an empty extra row is simply ignored
    fill(1, "Filter", "2oo"); expect(create()).toBeDisabled();
    expect(screen.getByText(/Check line 2/)).toBeInTheDocument();
  });
  it("does not turn a bad quantity into 1 or a bad discount into 0", () => {
    show(<NewBill />); fill(0, "Oil", "400", "x"); expect(create()).toBeDisabled();
    fill(0, "Oil", "400", "2"); expect(create()).toBeEnabled();
    type(screen.getByLabelText("Discount (₹)"), "5o"); expect(create()).toBeDisabled();
  });
});
