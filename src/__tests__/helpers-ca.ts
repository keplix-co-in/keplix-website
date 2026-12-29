import type { CaPack } from "@/lib/caPack";
import type { ExportBill, ExportNote, Row } from "@/lib/exportFiles";
/** One made-up month that has every kind of record, in paise. Used by the "Export for CA" tests. */
const h = (c = 0, s = 0, i = 0) => ({ cgstPaise: c, sgstPaise: s, igstPaise: i });
export const caPack = (o: Partial<CaPack> = {}): CaPack => ({
  month: "2026-11", from: "2026-11-01", to: "2026-11-30", garage: { name: "G", gstin: "27ABCDE1234F1Z5", gstType: "regular" }, payHidden: false,
  purchases: [
    { id: "p1", no: "PB-1", billNo: "GAP/1", date: "2026-11-05", supplierId: "s1", supplier: "Gupta Auto", gstin: "27AAAAA0000A1Z5", phone: "9876543210", ...h(900, 900), taxablePaise: 10000, taxPaise: 1800, freightPaise: 500, roundOffPaise: -30, totalPaise: 12270, claim: true, hasPhoto: true, rates: [{ rate: 18, taxablePaise: 10000, taxPaise: 1800, ...h(900, 900) }] },
    { id: "p2", no: "PB-2", billNo: "D/2", date: "2026-11-12", supplierId: "s2", supplier: "Delhi Spares", gstin: null, phone: null, ...h(0, 0, 3600), taxablePaise: 20000, taxPaise: 3600, freightPaise: 0, roundOffPaise: 0, totalPaise: 23600, claim: false, hasPhoto: false, rates: [{ rate: 18, taxablePaise: 20000, taxPaise: 3600, ...h(0, 0, 3600) }] },
  ],
  payments: [{ id: "y1", date: "2026-11-20", supplier: "Gupta Auto", gstin: "27AAAAA0000A1Z5", billNo: "GAP/1", amountPaise: 12000, tdsPaise: 270, mode: "bank", ref: "UTR1" }],
  returns: [{ id: "r1", no: "SR-1", date: "2026-11-22", supplier: "Gupta Auto", gstin: "27AAAAA0000A1Z5", reason: "Wrong part", ...h(90, 90), taxablePaise: 1000, taxPaise: 180, totalPaise: 1180, creditPaise: 1180, claim: true, rates: [{ rate: 18, taxablePaise: 1000, taxPaise: 180, ...h(90, 90) }] }],
  expenses: [{ id: "e1", date: "2026-11-08", category: "Rent", paidTo: "Landlord", note: "", gstin: null, amountPaise: 50000, mode: "cash", ...h() }, { id: "e2", date: "2026-11-09", category: "Tools", paidTo: "Shop", note: "", gstin: "27AAAAA0000A1Z5", amountPaise: 11800, mode: "upi", ...h(900, 900) }],
  salaries: [{ id: "l1", date: "2026-11-30", staff: "Ravi", month: "2026-11", payPaise: 30000, incentivePaise: 2000, advancePaise: 5000, netPaise: 27000, mode: "bank" }],
  advances: [{ id: "a1", date: "2026-11-10", staff: "Ravi", amountPaise: 5000, mode: "cash", note: "" }],
  cash: [{ id: "c1", date: "2026-11-15", kind: "deposit", amountPaise: 40000, note: "Slip 77" }, { id: "c2", date: "2026-11-02", kind: "owner_in", amountPaise: 10000, note: "" }, { id: "c3", date: "2026-11-28", kind: "owner_out", amountPaise: 6000, note: "Home" }],
  fixes: { noGstin: [{ supplierId: "s2", name: "Delhi Spares", bills: 1, totalPaise: 23600, taxPaise: 3600 }], noHsn: [{ id: "x", name: "Wiper blade" }, { id: "y", name: "Coolant" }], noPhoto: [{ id: "p2", no: "PB-2", supplier: "Delhi Spares", totalPaise: 23600 }] },
  status: { gstr1At: "2026-12-10T05:00:00Z", closedAt: null, packAt: null, prevMonth: "2026-10", prevClosedAt: "2026-11-19T05:00:00Z" }, ca: { name: "", email: "" }, check: null, ...o,
});
const rate = { rate: 18, taxablePaise: 100000, cgstPaise: 9000, sgstPaise: 9000, igstPaise: 0, taxPaise: 18000 };
const bill = (o: object) => ({ number: 1, invoiceNo: "SM/1", date: "2026-11-09", customer: "Neha", gstin: "", supplyType: "B2C", pos: "27", status: "issued", totalPaise: 118000, paidPaise: 118000, balancePaise: 0, paidBy: "upi", rates: [rate], ...o }) as unknown as ExportBill;
export const bills = [bill({}), bill({ number: 2, invoiceNo: "SM/2", paidPaise: 18000, balancePaise: 100000 }), bill({ number: 3, invoiceNo: "SM/3", status: "cancelled", balancePaise: 118000, paidPaise: 0 }), bill({ number: 4, invoiceNo: "SM/4", totalPaise: 0, paidPaise: 0, rates: [] })];
export const notes = [{ no: "CN/1", date: "2026-11-20", invoiceNo: "SM/1", customer: "Neha", gstin: "", pos: "27", totalPaise: 11800, rates: [{ rate: 18, taxablePaise: 10000, cgstPaise: 900, sgstPaise: 900, igstPaise: 0, taxPaise: 1800 }] }] as unknown as ExportNote[];
export const receipts: Row[] = [{ date: "2026-11-09", billNumber: "SM/1", customer: "Neha", method: "upi", utr: "1", amountPaise: 118000 }, { date: "2026-11-21", billNumber: "SM/1", customer: "Neha", method: "cash", utr: "", amountPaise: -11800 }];
export const gst = (o: object = {}) => ({ month: "2026-11", gstin: "27ABCDE1234F1Z5", gstType: "regular", name: "G", taxableSalesPaise: 190000, invoiceCount: 3, gstCollectedPaise: 34200, cgstPaise: 17100, sgstPaise: 17100, igstPaise: 0, inputCreditPaise: 3420, inputCgstPaise: 1710, inputSgstPaise: 1710, inputIgstPaise: 0, returnedGst: h(90, 90), toPayPaise: 30780, creditLeftPaise: 0, blockedCreditPaise: 0, rentNoGstinPaise: 0, creditNoteCount: 1, gstr1: [{ type: "B2C", invoices: 3, taxablePaise: 190000, cgstPaise: 17100, sgstPaise: 17100, igstPaise: 0, taxPaise: 34200 }], hsn: [{ code: "8708", what: "Parts", rate: 18, taxablePaise: 190000, cgstPaise: 17100, sgstPaise: 17100, igstPaise: 0, taxPaise: 34200 }], ...o });
