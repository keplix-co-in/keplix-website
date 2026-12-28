import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { bills, caPack, gst, notes } from "./helpers-ca";
import type { Check2b } from "@/lib/caPack";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
const m = vi.hoisted(() => ({ perms: ["reports.view", "roles.manage"], api: { caPack: vi.fn(), gstReport: vi.fn(), billsExport: vi.fn(), payments: vi.fn(), exportHistory: vi.fn(), tallyLedgers: vi.fn(), logExport: vi.fn(), gstr1: vi.fn(), markCaMonth: vi.fn(), saveCa: vi.fn(), saveGstr2b: vi.fn(), saveTallyLedgers: vi.fn() } }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => (p: string) => m.perms.includes(p), useMe: () => ({ data: { permissions: m.perms, user: { name: "Pooja" }, role: { name: "Owner", key: "owner" }, garage: { name: "G" } } }) }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: m.api }));
import Export from "@/app/app/export/page";

const heads = (c = 0, s = 0, i = 0) => ({ cgstPaise: c, sgstPaise: s, igstPaise: i });
const check: Check2b = { at: "2026-12-16T05:50:00Z", by: "Pooja", match: { count: 1, paise: 1800 }, differs: { count: 1, paise: 180 }, notFiled: { count: 1, paise: 2205 }, notEntered: { count: 1, paise: 972 }, otherMonth: { count: 0, paise: 0 }, matched: [{ gstin: "27AAAAA0000A1Z5", supplier: "Gupta Auto", bills: 1, gstPaise: 1800 }], portalMatch: heads(900, 900), portalDiffers: heads(675, 675), returnedPaise: 0, toPayPaise: 31050, creditLeftPaise: 0, morePaise: 238500,
  look: [{ kind: "differs", why: "swapped", supplier: "Verma Traders", supplierId: "s3", phone: null, gstin: "x", billNo: "VT/1", date: "2026-11-18", purchaseId: "p9", expenseId: null, ownPaise: 1530, portalPaise: 1350, taxablePaise: 0 }, { kind: "notFiled", why: "notFiled", supplier: "Gupta Auto", supplierId: "s1", phone: "9876543210", gstin: "y", billNo: "GAP/9", date: "2026-11-19", purchaseId: "p8", expenseId: null, ownPaise: 2205, portalPaise: null, taxablePaise: 0 }, { kind: "notEntered", why: "notEntered", supplier: "New Shop", supplierId: null, phone: null, gstin: "z", billNo: "N/1", date: "2026-11-20", purchaseId: null, expenseId: null, ownPaise: null, portalPaise: 972, taxablePaise: 0 }] };
const open = async () => { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Export /></QueryClientProvider>); await screen.findByRole("button", { name: /Month pack$/ }); };
// jsdom blobs have no arrayBuffer().
const bytes = (b: Blob) => new Promise<ArrayBuffer>((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result as ArrayBuffer); f.onerror = () => no(f.error); f.readAsArrayBuffer(b); });
const tab = (name: string) => fireEvent.click(within(screen.getByRole("group", { name: "Page tabs" })).getByRole("button", { name }));

describe("Export for CA", () => {
  let blobs: Blob[]; let names: string[];
  beforeEach(() => {
    vi.clearAllMocks(); m.perms = ["reports.view", "roles.manage"]; blobs = []; names = [];
    m.api.caPack.mockImplementation(async (month: string) => caPack({ month })); m.api.gstReport.mockResolvedValue(gst()); m.api.billsExport.mockResolvedValue({ bills, creditNotes: notes }); m.api.payments.mockResolvedValue([]);
    m.api.exportHistory.mockResolvedValue([{ at: "2026-12-10T05:00:00Z", month: "2026-10", formats: ["Month pack"], by: "Pooja", sentTo: "Anil Gupta" }]); m.api.tallyLedgers.mockResolvedValue({}); m.api.logExport.mockResolvedValue({}); m.api.gstr1.mockResolvedValue({ file: { x: 1 }, problems: ["Bill SM/1 has no state"] });
    for (const f of [m.api.markCaMonth, m.api.saveCa, m.api.saveGstr2b, m.api.saveTallyLedgers]) f.mockResolvedValue({});
    URL.createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return "blob:x"; }) as never; URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
  });

  it("shows the month pack: what to fix, what is inside, bills, names and past exports", async () => {
    await open();
    expect(screen.getByRole("heading", { level: 2, name: /is ready, with 3 things to fix/ })).toBeInTheDocument();
    for (const h of ["Fix these first", "What is inside the pack", "Purchase bills", "Names used in Tally", "Past exports"]) expect(screen.getByRole("heading", { name: h })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add GSTIN" })).toHaveAttribute("href", "/app/suppliers");
    expect(screen.getByText("Month pack, October")).toBeInTheDocument(); expect(screen.getByText("Anil Gupta")).toBeInTheDocument();
    expect(screen.getByText("October closed on 19 Nov")).toBeInTheDocument();
  });
  it("downloads one zip with three files and writes it down", async () => {
    await open(); fireEvent.click(screen.getByRole("button", { name: "Download month pack" }));
    await screen.findByRole("button", { name: /Pack downloaded/ });
    expect(names[0]).toMatch(/^keplix-month-pack-\d{4}-\d\d\.zip$/);
    const text = new TextDecoder("latin1").decode(await bytes(blobs[0]!)); for (const f of [/keplix-[\d-]+\.xlsx/, /tally-[\d-]+\.xml/, /gstr1-[\d-]+\.json/]) expect(text).toMatch(f);
    expect(m.api.logExport.mock.calls[0]![0]).toMatchObject({ formats: ["Month pack"], by: "Pooja", kind: "download" }); expect(await screen.findByText("Bill SM/1 has no state")).toBeInTheDocument();
  });
  it("does not say downloaded when the GSTR-1 cannot be made", async () => {
    m.api.gstr1.mockRejectedValue(new Error("No GSTIN")); await open(); fireEvent.click(screen.getByRole("button", { name: "Download month pack" }));
    expect(await screen.findByText(/No GSTIN/)).toBeInTheDocument(); expect(names).toEqual([]); expect(m.api.logExport).not.toHaveBeenCalled(); expect(screen.queryByText("Pack downloaded")).toBeNull();
  });
  it("asks for the CA first, then saves the name", async () => {
    await open(); fireEvent.click(screen.getByRole("button", { name: "Email to your CA" }));
    fireEvent.change(screen.getByLabelText("Name of your CA"), { target: { value: "Anil Gupta" } }); fireEvent.change(screen.getByLabelText("CA email"), { target: { value: "ca@x.in" } }); fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(m.api.saveCa.mock.calls[0]![0]).toEqual({ name: "Anil Gupta", email: "ca@x.in" })); expect(m.api.logExport).not.toHaveBeenCalled();
  });
  it("counts the pack as sent only after the person says the mail went", async () => {
    m.api.caPack.mockImplementation(async (month: string) => caPack({ month, ca: { name: "Anil Gupta", email: "ca@x.in" } })); await open();
    const mail = async () => { fireEvent.click(screen.getByRole("button", { name: "Email to Anil Gupta" })); return screen.findByRole("button", { name: "Yes, I sent it" }); };
    await mail(); expect(m.api.logExport.mock.calls.map((c) => c[0].kind)).toEqual(["download"]);
    fireEvent.click(screen.getByRole("button", { name: "Not yet" })); expect(screen.queryByText(/Did you send the mail/)).toBeNull(); expect(m.api.logExport).toHaveBeenCalledTimes(1);
    const yes = await mail(); m.api.logExport.mockRejectedValueOnce(new Error("down")); fireEvent.click(yes); await waitFor(() => expect(m.api.logExport).toHaveBeenCalledTimes(3));
    await waitFor(() => expect(screen.getByRole("button", { name: "Yes, I sent it" })).toBeEnabled()); fireEvent.click(screen.getByRole("button", { name: "Yes, I sent it" }));
    await waitFor(() => expect(screen.queryByText(/Did you send the mail/)).toBeNull()); expect(m.api.logExport.mock.calls.at(-1)![0]).toMatchObject({ kind: "share", sentTo: "Anil Gupta", email: "ca@x.in" });
  });
  it("makes no file while the garage's Tally names are missing, and lets the person try again", async () => {
    m.api.tallyLedgers.mockRejectedValueOnce(new Error("down")); render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Export /></QueryClientProvider>);
    const retry = await screen.findByRole("button", { name: /again/i }); expect(screen.queryByRole("button", { name: "Download month pack" })).toBeNull();
    fireEvent.click(retry); expect(await screen.findByRole("button", { name: "Download month pack" })).toBeInTheDocument();
  });
  it("marks and undoes a step", async () => {
    await open(); fireEvent.click(screen.getByRole("button", { name: "CA closes the month: Mark done" })); await waitFor(() => expect(m.api.markCaMonth.mock.calls[0]![0]).toMatchObject({ step: "closed", done: true }));
    fireEvent.click(await screen.findByRole("button", { name: "Sales filed: Undo" })); await waitFor(() => expect(m.api.markCaMonth.mock.calls[1]?.[0]).toMatchObject({ step: "gstr1", done: false }));
  });
  it("only the owner can change the Tally names", async () => {
    await open(); fireEvent.click(screen.getByRole("button", { name: "Change names" })); fireEvent.change(screen.getByLabelText("Parts bought"), { target: { value: "Spares" } }); fireEvent.click(screen.getByRole("button", { name: "Save names" }));
    await waitFor(() => expect(m.api.saveTallyLedgers.mock.calls[0]![0]).toMatchObject({ purchase: "Spares" }));
  });
  it("an accountant sees no button for the names, and a role without reports sees no page", async () => {
    m.perms = ["reports.view"]; await open(); expect(screen.queryByRole("button", { name: "Change names" })).toBeNull(); expect(screen.getByText("Only the owner changes ledger names.")).toBeInTheDocument();
  });
  it("a role without reports sees no page and nothing is loaded", () => {
    m.perms = []; render(<QueryClientProvider client={new QueryClient()}><Export /></QueryClientProvider>); expect(screen.queryByText("Purchase bills")).toBeNull(); expect(m.api.caPack).not.toHaveBeenCalled();
  });
  it("hides salaries and advances from a role that may not see pay", async () => { m.api.caPack.mockImplementation(async (month: string) => caPack({ month, payHidden: true })); await open(); expect(screen.getAllByText("Hidden")).toHaveLength(2); });
  it("shows bill dates without the year, and zero IGST as ₹0, as on the board", async () => {
    await open(); expect(within(screen.getByRole("region", { name: "Purchase bills" })).queryByText(/^\d+ \w+ \d{4}$/)).toBeNull();
    tab("GST summary"); expect(within(screen.getByRole("region", { name: "GST split" })).queryByText("–")).toBeNull();
  });
  it("checks a GSTR-2B file, and refuses the file of another month", async () => {
    await open(); tab("Check purchases"); const month = m.api.caPack.mock.calls[0]![0] as string;
    const give = (rtnprd: string) => { const f = new File([JSON.stringify({ data: { gstin: "27ABCDE1234F1Z5", rtnprd, docdata: { b2b: [{ ctin: "27AAAAA0000A1Z5", trdnm: "Gupta", inv: [{ inum: "1", dt: "05-11-2026", val: 118, txval: 100, cgst: 9, sgst: 9, igst: 0 }] }] } } })], "2b.json"); f.text ??= () => new Response(f).text(); fireEvent.change(screen.getByLabelText("GSTR-2B file"), { target: { files: [f] } }); };
    give("012020"); expect(await screen.findByText(/This file is for January 2020/)).toBeInTheDocument(); expect(m.api.saveGstr2b).not.toHaveBeenCalled();
    give(`${month.slice(5)}${month.slice(0, 4)}`); await waitFor(() => expect(m.api.saveGstr2b.mock.calls[0]?.[0]).toMatchObject({ month, gstin: "27ABCDE1234F1Z5", rows: [{ billNo: "1" }] }));
  });
  it("shows the bills to look at, each with the right button", async () => {
    m.api.caPack.mockImplementation(async (month: string) => caPack({ month, check })); await open(); expect(screen.getByText("3 bills need a look")).toBeInTheDocument(); tab("Check purchases");
    expect(screen.getByRole("link", { name: "Correct the bill" })).toHaveAttribute("href", "/app/purchases?supplierId=s3"); expect(screen.getByRole("link", { name: "Message supplier" }).getAttribute("href")).toMatch(/wa\.me\/919876543210/); expect(screen.getByRole("link", { name: "Add this bill" })).toHaveAttribute("href", "/app/purchases");
    expect(screen.getByText("₹55.35 on 3 bills")).toBeInTheDocument(); // 18 + 15.30 + 22.05
    tab("GST summary"); expect(screen.getByText("Verma Traders, portal amount")).toBeInTheDocument(); expect(screen.getByText(/more, until the open bills are sorted/)).toBeInTheDocument();
  });
  it("shows supplier credit notes and GST that is not claimable", async () => {
    m.api.caPack.mockImplementation(async (month: string) => caPack({ month, check: { ...check, supplierNotesPaise: 18000, noItcPaise: 9000 } })); await open(); tab("GST summary");
    expect(screen.getByText("Credit notes from suppliers").parentElement).toHaveTextContent("₹180"); expect(screen.getByText(/₹90 GST is left out because the portal/)).toBeInTheDocument();
  });
  it("a garage without regular GST sees no GSTR-1, no portal check and no due date", async () => {
    m.api.caPack.mockImplementation(async (month: string) => caPack({ month, garage: { name: "G", gstin: null, gstType: "unregistered" } })); m.api.gstReport.mockResolvedValue(gst({ gstType: "unregistered" })); await open();
    expect(screen.queryByRole("button", { name: "GSTR-1" })).toBeNull(); expect(screen.queryByText("Sales filed")).toBeNull(); tab("Check purchases"); expect(screen.getByText(/only for garages on regular GST/)).toBeInTheDocument();
    tab("GST summary"); expect(screen.queryByText(/GSTR-2B/)).toBeNull(); expect(screen.queryByText("To pay, as per your books")).toBeNull();
  });
  it("shows an error with a way to try again when the month does not load", async () => {
    m.api.caPack.mockRejectedValueOnce(new Error("down")); render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Export /></QueryClientProvider>);
    expect(await screen.findByText(/Could not load/)).toBeInTheDocument(); expect(screen.queryByRole("button", { name: "Download month pack" })).toBeNull();
  });
});
