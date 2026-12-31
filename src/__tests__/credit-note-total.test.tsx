import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import CreditNotePage from "@/app/app/bills/credit-note/page";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("bill=b1"), usePathname: () => "/app/bills/credit-note", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const bill = { id: "b1", number: 3, invoiceNo: "INV/26-27/0003", issuedAt: "2026-12-24T06:00:00Z", status: "issued", totalPaise: 118000, paidPaise: 0, balancePaise: 118000, customer: { id: "c1", name: "Asha", phone: "9810012345" }, payments: [], lines: [{ id: "l1", name: "Service", kind: "labour", hsn: "9987", qty: 1, totalPaise: 100000, taxPaise: 18000 }] };

it("the new bill total takes the credit off once, even after the bill reloads, and the form empties", async () => {
  // the server's bill already has the credit taken off when it is read again
  const data: [RegExp, unknown][] = [[/POST .*credit-note/, { note: { id: "n1", no: "CN/26-27/0001", billId: "b1", status: "created", mode: "udhaar", totalPaise: 11800, customerName: "Asha" } }], [/\/bills\/b1$/, { bill }], [/\/bills(\?|$)/, { bills: [bill] }]];
  let r!: ReturnType<typeof renderAs>;
  await act(async () => { r = renderAs(<CreditNotePage />, ["bills.create", "bills.cancel", "bills.view", "money.view"], { data }); });
  const input = await screen.findByLabelText("Credit for Service") as HTMLInputElement;
  fireEvent.change(input, { target: { value: "100" } });
  // nothing was paid on this bill, so it starts on reducing the dues; a UPI refund needs its payment number first
  expect((screen.getByLabelText("Adjust in dues (reduce what they owe)") as HTMLInputElement).checked).toBe(true);
  fireEvent.click(screen.getByLabelText("Refund by UPI to the customer"));
  expect((screen.getByRole("button", { name: "Create credit note" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("UTR of the refund"), { target: { value: "412345678901" } });
  data[1] = [/\/bills\/b1$/, { bill: { ...bill, totalPaise: 106200, balancePaise: 106200 } }];
  fireEvent.click(screen.getByRole("button", { name: "Create credit note" }));
  await screen.findByText(/bill now ₹1,062/);
  await waitFor(() => expect(r.calls.filter((c) => c === "/bills/b1").length).toBe(2));
  await act(async () => { await new Promise((x) => setTimeout(x, 20)); });
  expect(screen.getByText(/bill now ₹1,062/)).toBeTruthy();
  expect(input.value).toBe("");
  expect((screen.getByRole("button", { name: "Create credit note" }) as HTMLButtonElement).disabled).toBe(true);
});
