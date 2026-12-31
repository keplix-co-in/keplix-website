import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { meWith, renderAs } from "@/test/renderAs";
import BillPage from "@/app/app/bills/[id]/page";
import Receipt from "@/app/app/bills/[id]/receipt/page";
import CreditNotePage from "@/app/app/bills/credit-note/page";
import Payroll from "@/app/app/payroll/page";
import { AppShell } from "@/components/AppShell";
import { setStaffToken } from "@/lib/session";

// The serious problems from docs/garage-os/BREAK_TEST_2026-12-31.md, as the screens show them.
const replace = vi.fn(); let path = "/app/bills/b1";
vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("bill=b1"), usePathname: () => path, useRouter: () => ({ push: vi.fn(), replace, prefetch: vi.fn() }) }));
beforeEach(() => { replace.mockClear(); path = "/app/bills/b1"; });

const pend = (amountPaise: number) => ({ id: "p1", method: "upi", status: "pending", amountPaise, utr: "412345670281", createdAt: "2026-12-24T07:00:00Z" });
const bill = (x: object = {}) => ({ id: "b1", number: 3, invoiceNo: "INV/26-27/0003", issuedAt: "2026-12-24T06:00:00Z", status: "issued", subtotalPaise: 100000, taxPaise: 18000, totalPaise: 118000, paidPaise: 0, balancePaise: 118000, customer: { id: "c1", name: "Asha", phone: "9810012345" }, payments: [], lines: [], ...x });
const params = Promise.resolve({ id: "b1" });
const ALL = ["bills.view", "bills.create", "bills.cancel", "payments.record", "payments.confirm", "money.view", "reports.view"];
async function show(el: React.ReactElement, b: object, perms = ALL) {
  let r!: ReturnType<typeof renderAs>;
  await act(async () => { r = renderAs(el, perms, { data: [[/\/bills\/b1\/upi/, { upiUri: "upi://pay?x=1", amountPaise: 1 }], [/\/bills\/b1$/, { bill: b }], [/\/bills(\?|$)/, { bills: [b] }]] });
    const me = meWith(perms); r.qc.setQueryData(["me"], { ...me, garage: { ...me.garage, upiId: "g@upi" } }); });
  return r;
}
const askedQr = (r: { calls: string[] }) => r.calls.filter((c) => c.endsWith("/upi")).length;

it("a bill whose whole sum is waiting to be checked shows no QR, and opens the check panel", async () => {
  const r = await show(<BillPage params={params} />, bill({ payments: [pend(118000)] }));
  fireEvent.click(await screen.findByRole("button", { name: "Check this payment" }));
  expect(askedQr(r)).toBe(0); expect(screen.queryByRole("img", { name: /UPI QR/ })).toBeNull();
  expect(screen.getByRole("button", { name: /reject|not received/i })).toBeTruthy();
});
it("a part waiting still shows the QR for the rest", async () => {
  const r = await show(<BillPage params={params} />, bill({ payments: [pend(50000)] }));
  expect(await screen.findByRole("img", { name: /UPI QR/ })).toBeTruthy(); expect(askedQr(r)).toBe(1);
});
it("someone who may not confirm payments gets no check button", async () => {
  await show(<BillPage params={params} />, bill({ payments: [pend(118000)] }), ["bills.view", "payments.record"]);
  await screen.findByText("Payments on this bill");
  expect(screen.queryByRole("button", { name: "Check this payment" })).toBeNull();
});
it("bill, receipt and credit note all show the name the bill was made for", async () => {
  const b = bill({ buyerName: "Verma Travels" });
  for (const el of [<BillPage key="b" params={params} />, <Receipt key="r" params={params} />, <CreditNotePage key="c" />]) {
    const r = await show(el, b);
    await waitFor(() => expect(r.container.textContent).toContain("Verma Travels"));
    r.unmount();
  }
});
it("the salary sheet marks a person who left", async () => {
  const row = { membershipId: "m1", name: "Ravi", phone: null, role: "Mechanic", type: "monthly", days: 10, ratePaise: 2500000, payPaise: 1000000, incentivePaise: 0, advancePaise: 0, netPaise: 1000000, paid: null };
  const sheet = { month: "2026-12", workingDays: 27, rows: [{ ...row, left: true }, { ...row, membershipId: "m2", name: "Imran" }], totals: { netPaise: 0, paidPaise: 0, duePaise: 0, paidCount: 0, advancesCutPaise: 0, laterAdvancesPaise: 0 } };
  await act(async () => { renderAs(<Payroll />, ALL, { roleKey: "owner", data: [[/payroll|salary|sheet/, sheet]] }); });
  expect(await screen.findAllByText(/Left the garage/)).toHaveLength(1);
});
it.each([[false, true], [true, false]])("unfinished setup, plan ended = %s: owner is sent to setup = %s", async (planEnded, sent) => {
  setStaffToken("t");
  await act(async () => { const r = renderAs(<AppShell><p>records</p></AppShell>, ALL, { roleKey: "owner" });
    const me = meWith(ALL, "owner"); r.qc.setQueryData(["me"], { ...me, planEnded, garage: { ...me.garage, setupPending: true } }); });
  await act(async () => { await new Promise((x) => setTimeout(x, 20)); });
  expect(replace.mock.calls.some(([to]) => /onboarding|setup|welcome/.test(String(to)))).toBe(sent);
  if (!sent) expect(screen.getByText("records")).toBeTruthy();
});
