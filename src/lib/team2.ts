import { body, qs, request } from "@/lib/api";

/** Round 5 calls: salary sheet, advances, incentives, per-person overrides, mechanic report, team overview, monthly/profit/customer reports, settings. */
export interface PayRow { membershipId: string; name: string; phone?: string | null; role: string; /** Has left the garage; the last salary is still shown. */ left?: boolean; type: "monthly" | "daily"; days: number; ratePaise: number; payPaise: number; incentivePaise: number; advancePaise: number; netPaise: number; /** Advance still to take back after this salary. */ carriedPaise?: number; nothingToPay?: boolean; paid: { mode: string; paidAt: string } | null }
export interface Sheet { month: string; workingDays: number; rows: PayRow[]; totals: { netPaise: number; paidPaise: number; duePaise: number; paidCount: number; advancesCutPaise: number; laterAdvancesPaise: number } }
export interface Rules { perJobPaise: number; sharePct: number; targetPaise: number }
export interface IncRow { membershipId: string; name: string; jobs: number; labourPaise: number; above: number; r1: number; r2: number; total: number }
export interface Advance { id: string; membershipId: string; name: string; amountPaise: number; takenOn: string; deductMonth: string; note: string | null }
export interface MechRow { membershipId: string; name: string; jobs: number; presentHours: number; billedHours: number; efficiencyPct: number | null; quick: number; revenuePaise: number; avgRating: number | null }
export interface TeamRow { membershipId: string; name: string; role: string; jobs: number; hours: number; quick: number; now: { number: number; title: string } | null; attendance: (string | null)[] }
export interface Monthly {
  month: string; garageName: string; upiId: string | null;
  tiles: { billedPaise: number; billedChangePct: number | null; jobs: number; jobsChange: number; avgBillPaise: number; avgBillChangePct: number | null; expensesPaise: number; expensesChangePct: number | null; udhaarPaise: number; udhaarChangePaise: number };
  weeks: { label: string; billedPaise: number }[]; labourPaise: number; partsPaise: number; beforeGstPaise: number; upiPaise: number; cashPaise: number; paidOnDayPaise: number;
  udhaar: { openingPaise: number; newPaise: number; recoveredPaise: number; closingPaise: number; waitingForCheckPaise?: number };
  gst: { cgstPaise: number; sgstPaise: number; igstPaise?: number; totalPaise: number; taxablePaise: number };
  topServices: { name: string; jobs: number; amountPaise: number }[]; expenses: { categoryId: string; name: string; amountPaise: number }[]; expensesTotalPaise: number; expensesGstClaimedPaise?: number; expensesNetPaise?: number;
  compare: { prevMonth: string; rows: { key: string; label: string; prev: number; cur: number; changePct: number | null }[] };
}
export interface ProfitRow { jobId: string; number: number; plate: string; car: string; type: string; billedPaise: number; partsCostPaise: number; mechanicTimePaise: number; hours: number; profitPaise: number; marginPct: number; costMissing: boolean; low: boolean }
/** What the garage kept in the dates: sales before GST less parts used, salaries paid and other expenses. Money in paise. */
export interface ProfitFigures { salesPaise: number; labourPaise: number; partsPaise: number; otherSalesPaise: number; partsCostPaise: number; salariesPaise: number; mechanicSalariesPaise: number; /** includes writtenOffPaise */ otherExpensesPaise: number; writtenOffPaise: number; keptPaise: number; costMissingCount: number }
export interface ProfitReport extends ProfitFigures { from: string; to: string; prev: ProfitFigures & { from: string; to: string }; months: { month: string; keptPaise: number; salesPaise: number }[] }
export interface CustRow { customer: { id: string; name: string; phone?: string | null }; visits?: number; spentPaise: number; last: string; plate: string; car?: string; monthsAway?: number }
export interface SettingsRes<T> { section: string; values: T; canEdit: boolean }
export interface PlanPaymentRow { id: string; ref: string; plan: string; basePaise: number; gstPaise: number; amountPaise: number; status: "pending_check" | "paid" | "rejected"; /** Missing on a server older than online payment. */ method?: "upi" | "online"; paymentId?: string | null; utr: string | null; submittedAt: string; checkUntil: string | null; reviewedAt: string | null; rejectReason: string | null; periodFrom: string | null; periodTo: string | null; refundStatus: "asked" | "done" | "declined" | null; refundPaise: number | null; refundRef: string | null; refundedAt: string | null; refundAnswer: string | null; canAskRefund: boolean }
export interface PlanOrder { id: string; ref: string; plan: string; basePaise: number; gstPaise: number; amountPaise: number; expiresAt: string; upiId: string; payeeName: string; note: string; upiLink: string }
export type OnlineState = "paid" | "checking" | "open" | "closed" | "problem";
/** planEndsAt, checking, pay and payments are missing on a server older than plan payment. */
export interface PlanInfo { planEndsAt?: string | null; checking?: { plan: string; until: string } | null; pay?: { /** by UPI */ ready: boolean; /** through Razorpay */ online?: boolean; /** opened on Razorpay, not known to be paid yet */ openOrder?: string | null; gstRate: number }; payments?: PlanPaymentRow[]; plan: string; planName: string; trialDaysLeft: number; onTrial: boolean; ended?: boolean; usage: { logins: number; loginsIncluded: number | null; jobsThisMonth: number; jobsIncluded: number | null }; plans: { key: string; name: string; tag: string; pricePaise: number; jobs: number | null; logins: number | null; modules?: import("./plans").Module[] }[]; invoices: { no: string; date: string; amountPaise: number; utr: string }[] }

export interface PrivacyInfo { customers: { total: number; ownCustomers: number; customerAgreed: number; legalDuty: number; noBasisRecorded: number }; retention: { what: string; keep: string; why: string }[]; deleteRequest: { requestedAt: string; finalOn: string } | null }

export const team2 = {
  privacy: () => request<PrivacyInfo>("/privacy"),
  exportCustomer: (id: string) => request<{ exportedOn: string; customer: Record<string, unknown> }>(`/privacy/customers/${id}/export`),
  eraseCustomer: (id: string) => request<{ ok: boolean; kept: string }>(`/privacy/customers/${id}/erase`, { method: "POST" }),
  requestGarageDelete: (garageName: string) => request<PrivacyInfo>("/privacy/garage-delete", { method: "POST", body: body({ garageName }) }),
  cancelGarageDelete: () => request<PrivacyInfo>("/privacy/garage-delete", { method: "DELETE" }),
  sheet: (month?: string) => request<Sheet>(`/payroll${qs({ month })}`),
  pay: (id: string, month: string, mode: "upi" | "cash" | "bank") => request<{ ok: boolean }>(`/payroll/${id}/pay`, { method: "POST", body: body({ month, mode }) }),
  payslip: (id: string, month: string) => request<PayRow & { garage: string; workingDays: number; month: string }>(`/payroll/${id}/payslip${qs({ month })}`),
  advances: (month?: string) => request<{ advances: Advance[] }>(`/advances${qs({ month })}`).then((r) => r.advances),
  addAdvance: (b: { membershipId: string; amountPaise: number; takenOn?: string; deductMonth?: string; note?: string; mode?: "upi" | "cash" | "bank" }) => request<{ id: string }>("/advances", { method: "POST", body: body(b) }),
  incentives: (month?: string) => request<{ month: string; rules: Rules; rows: IncRow[]; totals: { jobs: number; totalPaise: number } }>(`/incentives${qs({ month })}`),
  saveRules: (r: Partial<Rules>) => request<Rules>("/incentives/rules", { method: "PUT", body: body(r) }),
  overrides: (id: string) => request<{ role: { id: string; name: string; permissions: string[] }; overrides: { permission: string; granted: boolean; setBy: string | null; setAt: string }[] }>(`/staff/${id}/overrides`),
  setOverride: (id: string, permission: string, granted: boolean | null) => request<{ ok: boolean }>(`/staff/${id}/overrides`, { method: "PUT", body: body({ permission, granted }) }),
  comebacks: (id: string, month?: string) => request<{ month: string; jobs: number; comebacks: number }>(`/staff/${id}/comebacks${qs({ month })}`),
  mechanics: (month?: string) => request<{ month: string; rows: MechRow[]; totals: { jobs: number; quick: number; quickPct: number; avgEfficiencyPct: number | null; revenuePaise: number } }>(`/reports/mechanics${qs({ month })}`),
  team: (from?: string, to?: string) => request<{ from: string; to: string; days: string[]; rows: TeamRow[]; advances: Advance[] | null }>(`/team/overview${qs({ from, to })}`),
  monthly: (month?: string) => request<Monthly>(`/reports/monthly${qs({ month })}`),
  kept: (p: { from: string; to: string }) => request<ProfitReport>(`/reports/profit${qs(p)}`),
  profit: (p: { from?: string; to?: string; limit?: number } = {}) => request<{ rows: ProfitRow[]; totals: { billedPaise: number; profitPaise: number; marginPct: number; lowCount: number; missingCount: number; knownCount: number }; insights: { title: string; detail: string }[]; lowMarginPct: number }>(`/reports/profit-per-job${qs({ from: p.from, to: p.to, limit: p.limit ? String(p.limit) : undefined })}`),
  customers: (month?: string, p: { from?: string; to?: string } = {}) => request<{ month: string; /** only when dates were asked for */ period?: { from: string; to: string; newCustomers: number; returning: number }; newReturning: { month: string; newCustomers: number; returning: number }[]; visits: Record<string, number>; tiles: { customers: number; newThisMonth: number; newChange: number; returningThisMonth: number; lapsed: number }; top: CustRow[]; lapsed: CustRow[]; lapsedTotal: number; canSend: boolean }>(`/reports/customers${qs({ month, ...p })}`),
  section: <T,>(s: string) => request<SettingsRes<T>>(`/settings/${s}`),
  saveSection: <T,>(s: string, v: Partial<T>) => request<SettingsRes<T>>(`/settings/${s}`, { method: "PUT", body: body(v) }),
  plan: () => request<PlanInfo>("/plan"),
  planOrder: (plan: string) => request<PlanOrder>("/plan/orders", { method: "POST", body: body({ plan }) }),
  planOnline: (plan: string) => request<{ id: string; payUrl: string | null; state: OnlineState }>("/plan/online-orders", { method: "POST", body: body({ plan }) }),
  planOnlineCheck: (id: string) => request<{ state: OnlineState; payment: PlanPaymentRow | null }>(`/plan/online-orders/${encodeURIComponent(id)}/check`, { method: "POST" }),
  planUtr: (id: string, utr: string) => request<PlanPaymentRow>(`/plan/orders/${id}/utr`, { method: "POST", body: body({ utr }) }),
  planRefund: (id: string, reason: string) => request<PlanPaymentRow>(`/plan/orders/${id}/refund`, { method: "POST", body: body({ reason }) }),
};
export const monthName = (m: string, long = true) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: long ? "long" : "short", timeZone: "UTC" });
export const prevMonth = (m: string) => { const [y, mo] = m.split("-").map(Number) as [number, number]; return new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7); };
export const nextMonth = (m: string) => { const [y, mo] = m.split("-").map(Number) as [number, number]; return new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7); };
export const rupees = (paise: number) => Math.round(paise) / 100;
