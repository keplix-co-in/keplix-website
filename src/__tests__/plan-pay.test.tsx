import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HI } from "@/lib/hi";
import { HI_ERRORS } from "@/lib/hiErrors";
import { SERVER_TEXTS } from "@/lib/serverText";
import { loginLimit, planNow, planTitle } from "@/lib/plans";
import type { PlanInfo, PlanPaymentRow } from "@/lib/team2";

const api = vi.hoisted(() => ({ plan: vi.fn(), planOrder: vi.fn(), planUtr: vi.fn(), planRefund: vi.fn(), planOnline: vi.fn(), planOnlineCheck: vi.fn() }));
const openPayPage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/payOnline", async (orig) => ({ ...(await orig<object>()), openPayPage }));
const who = vi.hoisted(() => ({ role: "owner" }));
vi.mock("@/lib/team2", async (orig) => ({ ...(await orig<object>()), team2: api }));
vi.mock("@/hooks/useMe", () => ({ useMe: () => ({ isLoading: false, data: { user: { name: "Test" }, role: { key: who.role, name: who.role, permissions: [] } } }) }));
import { isPayPage } from "@/lib/payOnline";
import PlanPage from "@/app/app/settings/plan/page";

const plans = [["starter", "Workshop Starter", 99900], ["business", "Workshop Pro", 249900]].map(([key, name, pricePaise]) => ({ key, name, tag: "", pricePaise, jobs: null, logins: null, modules: [] })) as unknown as PlanInfo["plans"];
const info = (o: Partial<PlanInfo> = {}): PlanInfo => ({ plan: "free", planName: "Free trial", trialDaysLeft: 12, onTrial: true, ended: false, planEndsAt: null, checking: null, pay: { ready: true, gstRate: 18 }, payments: [], usage: { logins: 1, loginsIncluded: null, jobsThisMonth: 0, jobsIncluded: null }, plans, invoices: [], ...o });
const pay = (o: Partial<PlanPaymentRow> = {}): PlanPaymentRow => ({ id: "p1", ref: "KPXAAAA1111", plan: "starter", basePaise: 99900, gstPaise: 17982, amountPaise: 117882, status: "paid", utr: "412345678901", submittedAt: "2026-12-20T05:00:00Z", checkUntil: null, reviewedAt: "2026-12-20T06:00:00Z", rejectReason: null, periodFrom: "2026-12-20T05:00:00Z", periodTo: "2027-01-20T05:00:00Z", refundStatus: null, refundPaise: null, refundRef: null, refundedAt: null, refundAnswer: null, canAskRefund: false, ...o });
const order = { id: "o1", ref: "KPXBBBB2222", plan: "starter", basePaise: 99900, gstPaise: 17982, amountPaise: 117882, expiresAt: "2026-12-25T00:00:00Z", upiId: "keplix.test@upi", payeeName: "KEPLIX", note: "KPXBBBB2222", upiLink: "upi://pay?pa=keplix.test@upi&am=1178.82" };
const show = async (p: PlanInfo) => {
  api.plan.mockResolvedValue(p);
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PlanPage /></QueryClientProvider>);
  await screen.findByRole("heading", { name: "Plans" });
};
const names = () => screen.queryAllByRole("button").map((b) => b.textContent);

beforeEach(() => { vi.resetAllMocks(); who.role = "owner"; window.history.replaceState(null, "", "/app/settings/plan"); });

describe("paying for a plan", () => {
  it("opens the server's amount, takes only a 12-digit UTR, and sends it", async () => {
    api.planOrder.mockResolvedValue(order); api.planUtr.mockResolvedValue(pay({ status: "pending_check" }));
    await show(info());
    const buttons = screen.getAllByRole("button", { name: "Choose this plan" }); expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0]!);
    const box = within(await screen.findByRole("region", { name: "Pay by UPI" }));
    expect(api.planOrder.mock.calls[0]![0]).toBe("starter");
    expect(box.getByText("₹1,178.82")).toBeInTheDocument(); expect(box.getByText("₹179.82")).toBeInTheDocument();
    expect(box.getByText("keplix.test@upi")).toBeInTheDocument();
    expect(box.getByRole("link", { name: /Pay ₹1,178.82/ })).toHaveAttribute("href", order.upiLink);
    const field = box.getByLabelText(/UTR \(12 digits\)/);
    fireEvent.change(field, { target: { value: "4123 4567" } });
    expect(field).toHaveValue("41234567"); expect(box.getByRole("button", { name: "I have paid" })).toBeDisabled();
    fireEvent.change(field, { target: { value: "4123-4567-8901-99" } });
    fireEvent.click(box.getByRole("button", { name: "I have paid" }));
    await waitFor(() => expect(api.planUtr).toHaveBeenCalledWith("o1", "412345678901"));
    await waitFor(() => expect(screen.queryByRole("region", { name: "Pay by UPI" })).toBeNull());
    expect(api.plan.mock.calls.length).toBeGreaterThan(1);
  });
  it("shows the refusal and keeps the typed UTR", async () => {
    api.planOrder.mockResolvedValue(order); api.planUtr.mockRejectedValue(new Error("This UTR was already used. Check the number in your UPI app."));
    await show(info()); fireEvent.click(screen.getAllByRole("button", { name: "Choose this plan" })[0]!);
    const field = await screen.findByLabelText(/UTR \(12 digits\)/); fireEvent.change(field, { target: { value: "412345678901" } });
    fireEvent.click(screen.getByRole("button", { name: "I have paid" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument(); expect(field).toHaveValue("412345678901");
  });
  it("offers renew and move up on Starter, only renew on Pro", async () => {
    await show(info({ plan: "starter", planName: "Workshop Starter", onTrial: false, trialDaysLeft: 0, planEndsAt: "2027-01-20T05:00:00Z" }));
    expect(names()).toEqual(["Pay for the next month", "Move to this plan"]); expect(screen.getByText(/Your plan is active until/)).toBeInTheDocument();
  });
  it("Pro cannot buy Starter while it runs", async () => {
    await show(info({ plan: "business", planName: "Workshop Pro", onTrial: false, planEndsAt: "2027-01-20T05:00:00Z" })); expect(names()).toEqual(["Pay for the next month"]);
  });
  it.each([
    ["no end date", info({ plan: "business", planName: "Workshop Pro", onTrial: false })],
    ["a payment being checked", info({ payments: [pay({ status: "pending_check" })] })],
    ["UPI not set up", info({ pay: { ready: false, gstRate: 18 } })],
    ["an older server", info({ pay: undefined, payments: undefined, checking: undefined, planEndsAt: undefined })],
  ])("has no pay button with %s", async (_n, p) => { await show(p); expect(names()).toEqual([]); });
  it("tells the owner where to write when paying is not set up", async () => {
    await show(info({ pay: { ready: false, gstRate: 18 } }));
    expect(screen.getByRole("link", { name: "support@keplix.co.in" })).toHaveAttribute("href", "mailto:support@keplix.co.in");
  });
  it("says what is open while a first payment is checked after the trial", async () => {
    await show(info({ onTrial: false, trialDaysLeft: 0, planName: "No plan", checking: { plan: "starter", until: "2026-12-25T05:00:00Z" }, payments: [pay({ status: "pending_check" })] }));
    expect(screen.getByRole("status")).toHaveTextContent("You can use Workshop Starter until"); expect(screen.getByText("Open while we check your payment.")).toBeInTheDocument();
  });
  it("keeps the later end date on screen while a renewal is checked", async () => {
    await show(info({ plan: "starter", planName: "Workshop Starter", onTrial: false, trialDaysLeft: 0, planEndsAt: "2026-12-29T05:00:00Z", checking: { plan: "starter", until: "2026-12-26T05:00:00Z" }, payments: [pay({ status: "pending_check" })] }));
    expect(screen.getByRole("status")).toHaveTextContent("Your plan is active until 29 Dec 2026"); expect(screen.getByRole("status")).not.toHaveTextContent("26 Dec 2026");
  });
  it("does not say a running plan has yet to start when a renewal has no early access", async () => {
    await show(info({ plan: "starter", planName: "Workshop Starter", onTrial: false, trialDaysLeft: 0, planEndsAt: "2026-12-29T05:00:00Z", payments: [pay({ status: "pending_check" })] }));
    expect(screen.getByRole("status")).toHaveTextContent("Your plan is active until 29 Dec 2026");
  });
  it("still names the checking date when moving up to Pro", async () => {
    await show(info({ plan: "starter", planName: "Workshop Starter", onTrial: false, trialDaysLeft: 0, planEndsAt: "2027-01-08T05:00:00Z", checking: { plan: "business", until: "2026-12-26T05:00:00Z" }, payments: [pay({ plan: "business", status: "pending_check" })] }));
    expect(screen.getByRole("status")).toHaveTextContent("You can use Workshop Pro until 26 Dec 2026");
  });
  it("shows why a payment was refused, and sends a refund request with its reason", async () => {
    api.planRefund.mockResolvedValue(pay({ refundStatus: "asked" }));
    await show(info({ plan: "starter", planEndsAt: "2027-01-20T05:00:00Z", onTrial: false, payments: [pay({ canAskRefund: true }), pay({ id: "p2", status: "rejected", rejectReason: "No such UTR in the bank" })] }));
    expect(screen.getByText("No such UTR in the bank")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ask for a refund" }));
    expect(screen.getByRole("button", { name: "Ask for a refund" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Why do you want a refund?"), { target: { value: " Closing the garage " } });
    fireEvent.click(screen.getByRole("button", { name: "Ask for a refund" }));
    await waitFor(() => expect(api.planRefund).toHaveBeenCalledWith("p1", "Closing the garage"));
  });
  it("is for the owner only", () => { who.role = "manager"; render(<QueryClientProvider client={new QueryClient()}><PlanPage /></QueryClientProvider>); expect(api.plan).not.toHaveBeenCalled(); });
});

describe("paying online", () => {
  const online = (o: object = {}) => ({ ready: false, online: true, openOrder: null, gstRate: 18, ...o });
  const back = (id: string) => window.history.replaceState(null, "", `/app/settings/plan?paid=${id}&razorpay_payment_link_status=paid`);

  it("sends the owner to Razorpay for the plan they chose, even when UPI is also set up", async () => {
    api.planOnline.mockResolvedValue({ id: "order0001", payUrl: "https://rzp.io/i/abc", state: "open" });
    await show(info({ pay: online({ ready: true }) }));
    expect(screen.getByText(/secure page of Razorpay/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Choose this plan" })[1]!);
    await waitFor(() => expect(openPayPage).toHaveBeenCalledWith("https://rzp.io/i/abc"));
    expect(api.planOnline.mock.calls[0]![0]).toBe("business"); expect(api.planOrder).not.toHaveBeenCalled();
  });
  it("never opens any other address", async () => {
    api.planOnline.mockResolvedValue({ id: "order0001", payUrl: "https://rzp.io.evil.example/i/abc", state: "open" });
    await show(info({ pay: online() })); fireEvent.click(screen.getAllByRole("button", { name: "Choose this plan" })[0]!);
    expect(await screen.findByText(/There is a problem with your last payment/)).toBeInTheDocument(); expect(openPayPage).not.toHaveBeenCalled();
  });
  it("does not ask for money again when an earlier payment had arrived", async () => {
    api.planOnline.mockResolvedValue({ id: "order0001", payUrl: null, state: "paid" });
    await show(info({ pay: online() })); fireEvent.click(screen.getAllByRole("button", { name: "Choose this plan" })[0]!);
    expect(await screen.findByText("Payment received. Your plan is active.")).toBeInTheDocument(); expect(openPayPage).not.toHaveBeenCalled();
  });
  it("asks our server on return, ignores what the address claims, and cleans it", async () => {
    back("order0001"); api.planOnlineCheck.mockResolvedValue({ state: "closed", payment: null });
    await show(info({ pay: online({ openOrder: "order0002" }) }));
    expect(await screen.findByText(/This payment was not completed/)).toBeInTheDocument();
    expect(api.planOnlineCheck.mock.calls).toEqual([["order0001"]]); expect(window.location.search).toBe("");
  });
  it("shows the plan as active after a paid return, and reads the plan again", async () => {
    back("order0001"); api.planOnlineCheck.mockResolvedValue({ state: "paid", payment: pay() });
    await show(info({ pay: online() }));
    expect(await screen.findByText("Payment received. Your plan is active.")).toBeInTheDocument();
    await waitFor(() => expect(api.plan.mock.calls.length).toBeGreaterThan(1));
  });
  it("when the check fails it says not to pay again, and can look again", async () => {
    back("order0001"); api.planOnlineCheck.mockRejectedValueOnce(new Error("down")).mockResolvedValue({ state: "paid", payment: pay() });
    await show(info({ pay: online() }));
    expect(await screen.findByText(/Do not pay again/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByText("Payment received. Your plan is active.")).toBeInTheDocument();
  });
  it("finds a payment whose payer never came back, and stays quiet when there was none", async () => {
    api.planOnlineCheck.mockResolvedValue({ state: "open", payment: null });
    await show(info({ pay: online({ openOrder: "order0002" }) }));
    await waitFor(() => expect(api.planOnlineCheck).toHaveBeenCalledWith("order0002"));
    expect(screen.queryByRole("status")).toBeNull();
  });
  it("a strange order id in the address is never sent", async () => { back("..%2Fadmin"); await show(info({ pay: online() })); expect(api.planOnlineCheck).not.toHaveBeenCalled(); });
  it("names the Razorpay payment, and a refused one is not called Not found", async () => {
    await show(info({ pay: online(), payments: [pay({ method: "online", utr: null, paymentId: "pay_Test1", status: "pending_check" }), pay({ id: "p2", method: "online", utr: null, paymentId: "pay_Test2", status: "rejected" })] }));
    expect(screen.getByRole("status")).toHaveTextContent("Razorpay pay_Test1"); expect(screen.getByRole("status")).toHaveTextContent("We have received your money");
    expect(screen.getByText("Not accepted")).toBeInTheDocument(); expect(screen.queryByText("Not found")).toBeNull(); expect(names()).toEqual([]);
  });
  it.each([["https://rzp.io/i/a", true], ["https://api.razorpay.com/x", true], ["http://rzp.io/i/a", false], ["https://rzp.io@evil.example/", false], ["https://notrazorpay.com/", false], ["javascript:alert(1)", false], ["", false]])("%s is a pay page: %s", (u, want) => expect(isPayPage(u)).toBe(want));
});

describe("the plan open right now", () => {
  const now = Date.parse("2026-12-23T00:00:00Z"); const past = "2026-12-01T00:00:00Z"; const next = "2027-01-10T00:00:00Z";
  it.each([
    [{ plan: "business", planEndsAt: null }, "business"], [{ plan: "starter", planEndsAt: next }, "starter"], [{ plan: "business", planEndsAt: past }, "free"],
    [{ plan: "business", planEndsAt: past, checkPlan: "starter", checkUntil: next }, "starter"], [{ plan: "starter", planEndsAt: next, checkPlan: "business", checkUntil: next }, "business"],
    [{ plan: "business", planEndsAt: next, checkPlan: "starter", checkUntil: next }, "business"], [{ plan: "free", checkPlan: "business", checkUntil: past }, "free"],
  ])("%o", (g, want) => expect(planNow(g, now)).toBe(want));
  it("an ended Pro plan is not called Pro and has the login limit back", () => { const g = { plan: "business", planEndsAt: past }; expect(planTitle(g, now)).toBe("No plan"); expect(loginLimit(g, now)).toBe(5); });
});

it("every refusal and notice the server sends has Hindi", () => {
  expect(Object.keys(HI_ERRORS)).toContain("This UTR was already used. Check the number in your UPI app.");
  expect(SERVER_TEXTS.filter((t) => !HI[t])).toEqual([]);
});
