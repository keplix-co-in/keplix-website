import type { JobsReport, StockReport, AgeingReport } from "@/lib/api";
import type { ProfitReport } from "@/lib/team2";
import type { ReportData } from "@/lib/reportFile";

/** November 2026 at one garage, in paise. The figures agree with each other so tests can check sums. */
export const NOV = { from: "2026-11-01", to: "2026-11-30" };
const OCT = { from: "2026-10-01", to: "2026-10-31" };
const L = 100_00000; // one lakh rupees in paise is 1,00,00,000
const nov = { salesPaise: 4 * L, labourPaise: 1.8 * L, partsPaise: 2.1 * L, otherSalesPaise: 0.1 * L, partsCostPaise: 1.4 * L, salariesPaise: 1 * L, mechanicSalariesPaise: 0.7 * L, otherExpensesPaise: 0.4 * L, writtenOffPaise: 0, keptPaise: 1.2 * L, costMissingCount: 0 };
export const kept: ProfitReport = { ...NOV, ...nov, prev: { ...OCT, ...nov, keptPaise: 1 * L }, months: ["06", "07", "08", "09", "10", "11"].map((m, i) => ({ month: `2026-${m}`, keptPaise: (0.6 + i * 0.12) * L, salesPaise: (3 + i * 0.2) * L })) };
export const sales = {
  ...NOV, billedPaise: 4.72 * L, collectedPaise: 4.1 * L, jobs: 42, billCount: 44, avgBillPaise: 1072727, labourPaise: 1.8 * L, partsPaise: 2.1 * L, otherPaise: 0.1 * L, taxPaise: 0.72 * L, unpaidPaise: 0.6 * L,
  byMode: [{ method: "upi", amountPaise: 3 * L }, { method: "cash", amountPaise: 1.1 * L }], paidByMode: [{ method: "upi", amountPaise: 3 * L }, { method: "cash", amountPaise: 1.12 * L }], paidUnrecordedPaise: 0,
  perDay: [{ date: "2026-11-03", billedPaise: 1.72 * L, collectedPaise: 1 * L, bills: 14 }, { date: "2026-11-12", billedPaise: 2 * L, collectedPaise: 2.1 * L, bills: 20 }, { date: "2026-11-29", billedPaise: 1 * L, collectedPaise: 1 * L, bills: 10 }],
  topServices: [{ name: "General service", jobs: 18, amountPaise: 0.9 * L }], prev: { ...OCT, billedPaise: 4 * L, collectedPaise: 3.8 * L, jobs: 30, avgBillPaise: 1000000 },
};
export const ageing: AgeingReport = { buckets: [{ key: "0-15", label: "0 to 15 days", customers: 1, totalPaise: 0.4 * L }, { key: "16-30", label: "16 to 30 days", customers: 0, totalPaise: 0 }, { key: "31-60", label: "31 to 60 days", customers: 0, totalPaise: 0 }, { key: "60+", label: "Over 60 days", customers: 1, totalPaise: 0.2 * L }], totalPaise: 0.6 * L, averageAgeDays: 30,
  customers: [{ customer: { id: "c1", name: "Sunil Kale", phone: "9800000001" }, balancePaise: 0.4 * L, oldestIssuedAt: "2026-11-20", ageDays: 10, bucket: "0-15", billCount: 1, plate: "MH12AB1234" }, { customer: { id: "c2", name: "Meena <Travels>", phone: null }, balancePaise: 0.2 * L, oldestIssuedAt: "2026-09-01", ageDays: 90, bucket: "60+", billCount: 2, plate: null }] };
const split = (full: number, quick: number) => ({ full, quick, avgFullDays: 1.5, avgFullMins: 2160, avgQuickMins: 40, longestFullDays: 3, longestFullMins: 4320, longestQuickMins: 60 });
export const jobs = { ...NOV, ...split(30, 12), done: 42, prevDone: 30, open: 7, openByStatus: [{ status: "in_progress", jobs: 5 }, { status: "ready", jobs: 2 }],
  weeks: [["01", "07", 8, 2], ["08", "14", 9, 4], ["15", "21", 7, 3], ["22", "28", 5, 2], ["29", "30", 1, 1]].map(([a, b, f, q]) => ({ label: `${a}-${b}`, from: `2026-11-${a}`, to: `2026-11-${b}`, full: f, quick: q, jobs: Number(f) + Number(q) })), months: [{ from: NOV.from, to: NOV.to, full: 30, quick: 12, jobs: 42 }], bestWeek: { label: "08-14", jobs: 13 },
  mechanics: [{ membershipId: "m1", name: "Imran", total: 28, daysPresent: 24, daysMarked: 25, ...split(20, 8) }, { membershipId: "m2", name: "Rahul", total: 14, daysPresent: 22, daysMarked: 25, ...split(10, 4), avgFullMins: 3000 }] } as unknown as JobsReport;
export const stock: StockReport = { ...NOV, asOf: "2026-11-30", partCount: 120, lowCount: 2, outCount: 1, valuePaise: 2.4 * L, slowValuePaise: 0.2 * L, groups: [{ group: "Brakes", valuePaise: 1.4 * L }, { group: "Oils", valuePaise: 1 * L }],
  low: [{ id: "p1", name: "Brake pad", onHand: 0, min: 6, group: "Brakes", supplier: "Bharat", lastsDays: 0 }, { id: "p2", name: "Engine oil", onHand: 3, min: 5, group: "Oils", supplier: null, lastsDays: 9 }], fast: [], slow: [{ id: "p3", name: "Old mirror", onHand: 1, min: 0, group: "Body", supplier: null, valuePaise: 0.2 * L, lastSold: null }] };
/** what the server sends to a manager: the same report with every rupee figure left out */
export const stockNoMoney: StockReport = { ...stock, valuePaise: undefined, slowValuePaise: undefined, groups: stock.groups.map((g) => ({ group: g.group })), slow: stock.slow.map((p) => ({ ...p, valuePaise: undefined })) };
export const customers = { month: "2026-11", period: { ...NOV, newCustomers: 12, returning: 26 }, newReturning: [{ month: "2026-11", newCustomers: 12, returning: 26 }], visits: { "1": 20, "2": 10, "3-4": 5, "5+": 3 }, tiles: { customers: 38, newThisMonth: 12, newChange: 2, returningThisMonth: 26, lapsed: 4 }, top: [{ customer: { id: "c1", name: "Sunil Kale" }, spentPaise: 0.8 * L, last: "2026-11-20", plate: "MH12AB1234" }], lapsed: [], lapsedTotal: 4, canSend: false };
export const low = [{ jobId: "j1", number: 141, plate: "MH12AB1234", car: "Swift", type: "Brakes", billedPaise: 500000, partsCostPaise: 420000, mechanicTimePaise: 60000, hours: 2, profitPaise: 20000, marginPct: 4, costMissing: false, low: true }];
export const all = { kept, low, sales, ageing, jobs, stock, customers } as unknown as ReportData;
