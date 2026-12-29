import { describe, expect, it } from "vitest";
import { bills, caPack, gst, notes, receipts } from "@/__tests__/helpers-ca";
import { BUY_DEFAULTS, tallyCounts, toTallyXml } from "./exportFiles";
import { caBook, fixRows, unpaidBills, type MonthData } from "./caPackBook";
import { read2b } from "./gstr2b";

const names = { sales: "Sales", cgst: "Output CGST 9%", sgst: "Output SGST 9%", igst: "Output IGST 18%", cash: "Cash", bank: "HDFC", roundoff: "Round Off", debtors: "Sundry Debtors", ...BUY_DEFAULTS };
const tr = (s: string, v?: Record<string, unknown>) => s.replace(/\{(\w)\}/g, (_, k) => String(v?.[k]));
const xml = (p = caPack()) => toTallyXml({ sales: bills, receipts, credit: notes, buying: p }, names);
const vouchers = (x: string) => x.match(/<VOUCHER [\s\S]*?<\/VOUCHER>/g) ?? [];
const lines = (v: string) => [...v.matchAll(/<LEDGERNAME>(.*?)<\/LEDGERNAME>[\s\S]*?<AMOUNT>(-?[\d.]+)<\/AMOUNT>/g)].map((m) => [m[1], Math.round(Number(m[2]) * 100)] as const);
const data = (o: Partial<MonthData> = {}): MonthData => ({ pack: caPack(), gst: gst() as unknown as MonthData["gst"], bills, notes, receipts, ...o });

describe("Tally file with the buying side", () => {
  it("every voucher balances to zero", () => { const all = vouchers(xml()); expect(all.length).toBeGreaterThan(10); for (const v of all) expect(lines(v).reduce((s, l) => s + l[1], 0), v).toBe(0); });
  it("the count on the page is the number of entries in the file, with cancelled and zero bills too", () => {
    for (const p of [caPack(), caPack({ purchases: [], payments: [], returns: [], expenses: [], salaries: [], advances: [], cash: [] })]) {
      const c = tallyCounts({ sales: bills, receipts, credit: notes, buying: p }, names);
      expect(c.total).toBe(vouchers(xml(p)).length); expect(c.sales + c.purchases + c.expenses + c.notes + c.cash).toBe(c.total);
    }
  });
  it("a supplier owes nothing once the bill is paid with TDS, and tax that cannot be claimed is not input GST", () => {
    const all = vouchers(xml()).flatMap(lines); const sum = (n: string) => all.filter((l) => l[0] === n).reduce((s, l) => s + l[1], 0);
    expect(Math.abs(sum("Gupta Auto"))).toBe(1180); // 12,270 bill, 12,000 + 270 paid, 1,180 sent back
    expect(all.some((l) => /IGST/.test(String(l[0])) && /Input/.test(String(l[0])))).toBe(false);
    expect(Math.abs(sum("TDS Payable"))).toBe(270); expect(sum("Staff Advances")).toBe(0);
  });
});

describe("money a supplier paid back", () => {
  const p = caPack({ purchases: [], returns: [], expenses: [], salaries: [], advances: [], cash: [], payments: [{ ...caPack().payments[0]!, billNo: "", amountPaise: -59000, tdsPaise: 0, mode: "cash", ref: "" }] });
  const only = { sales: [], receipts: [], credit: [], buying: p };
  it("is one balanced Receipt: cash comes in, the supplier's balance goes down", () => {
    const all = vouchers(toTallyXml(only, names)); expect(all).toHaveLength(1); expect(tallyCounts(only, names).total).toBe(1);
    expect(all[0]).toContain('VCHTYPE="Receipt"'); expect(lines(all[0]!)).toEqual([["Cash", -59000], ["Gupta Auto", 59000]]); // Tally: minus = debit
  });
  it("the month book explains the minus only when there is one", () => {
    const note = "A minus amount is money the supplier paid back."; const book = (x: MonthData) => JSON.stringify(caBook(x, "G", tr));
    expect(book(data({ pack: p }))).toContain(note); expect(book(data())).not.toContain(note);
  });
});

describe("cash to the bank and the owner's own money", () => {
  const only = (cash: ReturnType<typeof caPack>["cash"]) => ({ sales: [], receipts: [], credit: [], buying: caPack({ purchases: [], payments: [], returns: [], expenses: [], salaries: [], advances: [], cash }) });
  it("makes a Contra, a Receipt and a Payment, and touches no sales or cost ledger", () => {
    const a = only(caPack().cash); const all = vouchers(toTallyXml(a, names)); // Tally: minus = debit
    expect(all.map((v) => v.match(/VCHTYPE="(\w+)"/)![1])).toEqual(["Contra", "Receipt", "Payment"]);
    expect(all.map((v) => Object.fromEntries(lines(v)))).toEqual([{ HDFC: -40000, Cash: 40000 }, { Cash: -10000, [names.owner]: 10000 }, { [names.owner]: -6000, Cash: 6000 }]);
    expect(tallyCounts(a, names)).toMatchObject({ cash: 3, total: 3 });
  });
  it("a server that does not send the list yet gives no entries and no error", () => {
    const a = only(undefined); expect(vouchers(toTallyXml(a, names))).toHaveLength(0); expect(tallyCounts(a, names).cash).toBe(0);
  });
  it("the month book lists them and does not add money in and out together", () => {
    const t = caBook(data(), "G", tr).sheets.find((x) => x.name === "Cash and owner's money")!.tables[0]!;
    expect(t.rows.map((r) => r.slice(1))).toEqual([["Slip 77", 40000, null, null], ["", null, 10000, null], ["Home", null, null, 6000]]);
    expect(t.total).toEqual(["Total", null, 40000, 10000, 6000]);
  });
});

describe("Tally entries that must not mislead", () => {
  const one = (o: object) => vouchers(toTallyXml({ sales: [], receipts: [], credit: [], buying: caPack({ purchases: [], payments: [], returns: [], salaries: [], advances: [], cash: [], expenses: [{ ...caPack().expenses[1]!, ...o }] }) }, names)).flatMap(lines).map((l) => l[0]);
  it("names the tax ledger by the rate of the slip, and never guesses 18%", () => {
    expect(one({ amountPaise: 105000, cgstPaise: 2500, sgstPaise: 2500 })).toContain("Input CGST 2.5%");
    expect(one({ amountPaise: 11800, cgstPaise: 900, sgstPaise: 900 })).toContain("Input CGST 9%");
    const two = one({ amountPaise: 223000, cgstPaise: 11500, sgstPaise: 11500 }); expect(two).toContain("Input CGST mixed rate"); expect(two).toContain("Input SGST mixed rate"); expect(two.join()).not.toMatch(/9%/);
  });
  it("leaves out entries of zero rupees, in the file and in the count", () => {
    const none = caPack({ purchases: [], payments: [], returns: [], expenses: [], salaries: [], advances: [], cash: [] });
    const a = { sales: [{ ...bills[0]!, totalPaise: 0, rates: [] }], receipts: [{ ...receipts[0]!, amountPaise: 0 }], credit: [{ ...notes[0]!, totalPaise: 0, rates: [] }], buying: none };
    expect(vouchers(toTallyXml(a, names))).toHaveLength(0); expect(tallyCounts(a, names).total).toBe(0);
  });
});

describe("the month book", () => {
  it("has a sheet for every kind of record and its totals are right", () => {
    const b = caBook(data(), "G", tr); expect(b.sheets.map((s) => s.name)).toEqual(["Summary", "Sales bills", "Payments received", "Credit notes", "Unpaid bills", "HSN summary", "GSTR-1", "Purchase bills", "Payments to suppliers", "Goods sent back", "Expenses", "Salaries", "Staff advances", "Cash and owner's money"]);
    const last = (n: string, c: string) => { const t = b.sheets.find((s) => s.name === n)!.tables[0]!; return t.total![t.cols.findIndex((x) => x.label === c)]; };
    expect(last("Purchase bills", "Total")).toBe(35870); expect(last("Payments to suppliers", "Total")).toBe(12270); expect(last("Unpaid bills", "Unpaid")).toBe(100000); expect(last("Sales bills", "Bill total")).toBe(236000);
    for (const s of b.sheets) for (const t of s.tables) for (const r of t.rows) expect(r).toHaveLength(t.cols.length);
  });
  it("leaves pay out for a role that may not see it, and GSTR-1 for a garage not on regular GST", () => {
    const b = caBook(data({ pack: caPack({ payHidden: true, garage: { name: "G", gstin: null, gstType: "composition" } }) }), "G", tr); const n = b.sheets.map((s) => s.name);
    expect(n).not.toContain("Salaries"); expect(n).not.toContain("Staff advances"); expect(n).not.toContain("GSTR-1");
  });
  it("unpaid bills leave out the cancelled one", () => expect(unpaidBills(bills).map((b) => b.invoiceNo)).toEqual(["SM/2"]));
  it("lists what to fix, and joins many of the same kind", () => {
    expect(fixRows(caPack(), tr).map((f) => f.title)).toEqual(["Delhi Spares has no GSTIN", "2 parts have no HSN code", "PB-2 has no bill photo"]);
    const hsn = (n: number) => fixRows(caPack({ fixes: { noGstin: [], noPhoto: [], noHsn: Array.from({ length: n }, (_, i) => ({ id: `${i}`, name: `P${i}` })) } } as never), tr)[0]!.note;
    expect([1, 2, 3, 5].map(hsn)).toEqual(["P0", "P0 and P1", "P0, P1 and P2", "P0, P1, P2 and 2 more"]);
    const many = caPack({ fixes: { noGstin: Array.from({ length: 8 }, (_, i) => ({ supplierId: `s${i}`, name: `S${i}`, bills: 1, totalPaise: 100, taxPaise: 0 })), noHsn: [], noPhoto: Array.from({ length: 5 }, (_, i) => ({ id: `${i}`, no: `PB-${i}`, supplier: "S", totalPaise: 1 })) } });
    expect(fixRows(many, tr).map((f) => f.title)).toEqual(["S0 has no GSTIN", "S1 has no GSTIN", "S2 has no GSTIN", "S3 has no GSTIN", "4 more suppliers have no GSTIN", "5 purchase bills have no photo"]);
  });
});

describe("reading a GSTR-2B file", () => {
  const file = (b2b: unknown, extra: object = {}) => JSON.stringify({ data: { gstin: "27ABCDE1234F1Z5", rtnprd: "112026", docdata: { b2b, ...extra } } });
  const inv = { inum: "GAP/1", dt: "05-11-2026", val: 118, txval: 100, cgst: 9, sgst: 9, igst: 0 };
  it("reads the bills in paise", () => { const r = read2b(file([{ ctin: "27AAAAA0000A1Z5", trdnm: "Gupta", inv: [inv] }])); expect(r).toMatchObject({ ok: true, gstin: "27ABCDE1234F1Z5", month: "2026-11", rows: [{ gstin: "27AAAAA0000A1Z5", name: "Gupta", billNo: "GAP/1", date: "2026-11-05", taxablePaise: 10000, cgstPaise: 900, sgstPaise: 900, igstPaise: 0 }] }); });
  it("marks GST that cannot be claimed, and reads credit and debit notes", () => {
    const nt = (o: object) => ({ ntnum: "GAP/1", typ: "C", dt: "09-11-2026", txval: 10, cgst: 0.9, sgst: 0.9, igst: 0, itcavl: "Y", ...o }); const s = { ctin: "27AAAAA0000A1Z5", trdnm: "Gupta" };
    const r = read2b(file([{ ...s, inv: [{ ...inv, itcavl: "N" }, { ...inv, inum: "GAP/2", itcavl: "Y" }] }], { cdnr: [{ ...s, nt: [nt({}), nt({ ntnum: "D1", typ: "D" }), nt({ ntnum: "C2", itcavl: "N" }), nt({ ntnum: "C3" })] }], cdnra: [{ ...s, nt: [nt({ ntnum: "C3A", ontnum: "C3", cgst: 2, sgst: 2 })] }] }));
    if (!r.ok) throw new Error(r.why);
    expect(r.rows.map((x) => [x.billNo, x.cgstPaise, x.noItc, x.note])).toEqual([["GAP/1", 900, true, undefined], ["GAP/2", 900, undefined, undefined], ["GAP/1", 90, undefined, true], ["D1", 90, undefined, undefined], ["C3A", 200, undefined, true]]);
  });
  it("says why a wrong file is not taken", () => { expect(read2b("hello")).toMatchObject({ ok: false, why: "notJson" }); expect(read2b('{"a":1}')).toMatchObject({ ok: false, why: "not2b" }); expect(read2b(file([]))).toMatchObject({ ok: false, why: "empty" }); });
});
