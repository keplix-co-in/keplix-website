import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import BillFormatPage, { metadata } from "@/app/garage-bill-format/page";
import { billBook, COMPOSITION_LINE, docTitle, fileName, newRow, qtyMilli, rowProblem, shareText, sums, totalRows, whatsappUrl, type Draft, type Row } from "@/lib/freeBill";
import { toXlsx } from "@/lib/xlsx";

const row = (p: Partial<Row>): Row => ({ ...newRow(), ...p });
const rows = [row({ name: "Brake pads", code: "8708", rate: "2000" }), row({ kind: "labour", name: "Brake work", code: "998714", rate: "500" })];
const draft = (p: Partial<Draft> = {}): Draft => ({
  doc: "bill", both: false, garage: { name: "Asha Motors", address: "", phone: "9000000001", gstin: "07ABCDE1234F1Z5", gst: "regular" }, no: "12/A", date: "2026-12-29",
  customer: "Ravi", phone: "+91 98765 43210", address: "", customerGstin: "", vehicleNo: "DL 3C AB 1234", model: "WagonR", km: "", rows, work: "", items: "", promised: "", note: "", ...p,
});
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("adds up like the worked example in the GST guide", () => {
  const s = sums(rows, "regular");
  expect(s).toMatchObject({ before: 250000, taxes: [{ rate: 18, on: 250000, half: 22500 }], total: 295000 });
  expect(sums(rows, "none").total).toBe(250000);
  expect(sums(rows, "composition").taxes).toEqual([]);
});
it("keeps rates apart, halves equal, and part quantities exact", () => {
  const s = sums([row({ name: "Oil", qty: "3.5", rate: "333.33" }), row({ name: "X", rate: "99.99", gst: "5" }), row({ name: "Y", rate: "10", gst: "0" })], "regular");
  expect(s.lines[0].amount).toBe(116666);
  expect(s.taxes.map((t) => t.rate)).toEqual([18, 5]);
  expect(s.total).toBe(s.before + s.taxes.reduce((a, t) => a + 2 * t.half, 0));
  expect(totalRows(s)).toHaveLength(6);
});
it("catches wrong lines and leaves empty ones out", () => {
  expect([qtyMilli("1"), qtyMilli("0"), qtyMilli("-1"), qtyMilli("1e3"), qtyMilli("0.25")]).toEqual([1000, null, null, null, 250]);
  expect(rowProblem(newRow())).toBeNull();
  expect(rowProblem(row({ name: "Oil", rate: "abc" }))).toMatch(/price/);
  expect(rowProblem(row({ rate: "10" }))).toMatch(/what/);
  expect(sums([newRow(), row({ name: "Oil", rate: "abc" })], "none").lines).toEqual([]);
});
it("names the paper by GST kind", () => {
  expect([docTitle("bill", "none"), docTitle("bill", "regular"), docTitle("bill", "composition"), docTitle("estimate", "regular"), docTitle("job", "none")]).toEqual(["Bill", "Tax invoice", "Bill of supply", "Estimate", "Job card"]);
  expect(fileName(draft())).toBe("Tax-invoice-12-A-DL-3C-AB-1234");
});
it("writes the WhatsApp text and only trusts a full Indian mobile number", () => {
  const u = new URL(whatsappUrl(draft()));
  expect(u.pathname).toBe("/919876543210");
  expect(u.searchParams.get("text")).toContain("*Total: ₹2,950");
  expect(new URL(whatsappUrl(draft({ phone: "12345" }))).pathname).toBe("/");
  expect(shareText(draft({ doc: "job", work: "Check brakes" }))).not.toContain("₹");
});
it("makes a real Excel file, with the composition line when needed", () => {
  const b = billBook(draft({ garage: { ...draft().garage, gst: "composition" } }));
  expect(b.subtitle).toContain(COMPOSITION_LINE);
  expect(b.sheets[0].tables[1].cols.map((c) => c.label)).not.toContain("GST");
  for (const t of billBook(draft()).sheets[0].tables) for (const r of t.rows) expect(r).toHaveLength(t.cols.length);
  expect(toXlsx(billBook(draft()))).toBeTruthy();
  const left = (gst: "none" | "regular") => JSON.stringify(billBook(draft({ customerGstin: "07ABCDE1234F1Z5", garage: { ...draft().garage, gst } })));
  expect(left("regular")).toContain("07ABCDE1234F1Z5");
  expect(left("none"), "a GSTIN typed before GST was switched off is hidden on screen, so not in the file").not.toContain("07ABCDE1234F1Z5");
});

const type = (name: string | RegExp, value: string, i = 0) => fireEvent.change(screen.getAllByLabelText(name)[i], { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
it("stops an unfinished bill, then prints it under its own file name", () => {
  vi.useFakeTimers();
  const print = vi.fn(); vi.stubGlobal("print", print);
  render(<BillFormatPage />);
  press("Print or save PDF"); vi.runAllTimers();
  expect(screen.getByRole("alert").textContent).toMatch(/garage's name.*at least one line/i);
  expect(print).not.toHaveBeenCalled();
  type("Garage name", "Asha Motors"); type("Part", "Engine oil"); type("Price of one", "450");
  document.title = "Page";
  press("Print or save PDF"); vi.runAllTimers();
  expect(print).toHaveBeenCalledOnce(); expect(document.title).toBe("Bill");
  fireEvent(window, new Event("afterprint")); expect(document.title).toBe("Page");
  const paper = screen.getByRole("region", { name: "Your bill" });
  expect(within(paper).getByText("Engine oil")).toBeTruthy(); expect(paper.textContent).not.toMatch(/GST/);
  vi.useRealTimers(); vi.unstubAllGlobals();
});
it("asks a GST garage for GSTIN and bill number, and refuses another state's company", () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  render(<BillFormatPage />);
  type("Garage name", "Asha Motors"); type("Part", "Oil"); type("Price of one", "100");
  fireEvent.click(screen.getByRole("radio", { name: "GST registered" }));
  press("Send on WhatsApp");
  expect(screen.getByRole("alert").textContent).toMatch(/GSTIN must be 15.*bill number/);
  type("Your GSTIN", "07abcde1234f1z5"); type("Bill no.", "1"); type("Customer GSTIN", "27ABCDE1234F1Z5");
  press("Send on WhatsApp");
  expect(screen.getByRole("alert").textContent).toMatch(/another state/);
  expect(open).not.toHaveBeenCalled();
  type("Customer GSTIN", ""); press("Send on WhatsApp");
  expect(open).toHaveBeenCalledOnce();
});
it("remembers the garage only when ticked, and never the customer", () => {
  render(<BillFormatPage />);
  type("Garage name", "Asha Motors"); type("Customer name", "Ravi");
  expect(localStorage.length).toBe(0);
  fireEvent.click(screen.getByRole("checkbox"));
  type("Address", "Rohini");
  expect(JSON.stringify({ ...localStorage })).toMatch(/Asha Motors.*Rohini/);
  expect(JSON.stringify({ ...localStorage })).not.toMatch(/Ravi/);
  cleanup(); render(<BillFormatPage />);
  expect(screen.getByLabelText<HTMLInputElement>("Garage name").value).toBe("Asha Motors");
  fireEvent.click(screen.getByRole("checkbox"));
  expect(localStorage.length).toBe(0);
});
it("makes a job card in two languages with no prices", () => {
  render(<BillFormatPage />);
  fireEvent.click(screen.getByRole("radio", { name: "Job card" })); fireEvent.click(screen.getByRole("radio", { name: "English and Hindi" }));
  type("Work to do", "Check brakes\nChange oil");
  const paper = screen.getByRole("region", { name: "Your job card" });
  expect(within(paper).getAllByRole("listitem")).toHaveLength(2);
  expect(paper.textContent).toContain("जॉब कार्ड"); expect(paper.textContent).not.toContain("₹");
  expect(screen.queryByRole("button", { name: "Save as Excel" })).toBeNull();
});
it("is fit for Google", () => {
  expect(metadata).toMatchObject({ alternates: { canonical: "/garage-bill-format" }, robots: { index: true } });
  expect(String(metadata.description).length).toBeLessThanOrEqual(160);
});
