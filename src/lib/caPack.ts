/** What the server sends for "Export for CA": the buying side of one month, the fix list and the check against GSTR-2B. Money is in paise. */
export interface Heads { cgstPaise: number; sgstPaise: number; igstPaise: number }
export interface Split extends Heads { taxablePaise: number; taxPaise: number }
export interface RateSplit extends Split { rate: number }
export interface CaPurchase extends Split { id: string; no: string; billNo: string; date: string; supplierId: string; supplier: string; gstin: string | null; phone: string | null; freightPaise: number; roundOffPaise: number; totalPaise: number; claim: boolean; hasPhoto: boolean; rates: RateSplit[] }
export interface CaPayment { id: string; date: string; supplier: string; gstin: string | null; billNo: string; amountPaise: number; tdsPaise: number; mode: string; ref: string }
export interface CaReturn extends Split { id: string; no: string; date: string; supplier: string; gstin: string | null; reason: string; totalPaise: number; creditPaise: number; claim: boolean; rates: RateSplit[] }
/** The three GST amounts are only what may be claimed; the rest of the tax is part of the cost. */
export interface CaExpense extends Heads { id: string; date: string; category: string; paidTo: string; note: string; gstin: string | null; amountPaise: number; mode: string }
export interface CaSalary { id: string; date: string; staff: string; month: string; payPaise: number; incentivePaise: number; advancePaise: number; netPaise: number; mode: string }
export interface CaAdvance { id: string; date: string; staff: string; amountPaise: number; mode: string; note: string }
/** Cash taken to the bank, or money the owner put into or took out of the cash box. `note` is the bank slip or the reason. */
export interface CaCash { id: string; date: string; kind: "deposit" | "owner_in" | "owner_out"; amountPaise: number; note: string }
export interface Tile { count: number; paise: number }
export interface Look { kind: "differs" | "notFiled" | "notEntered"; why: "swapped" | "taxKind" | "amount" | "notFiled" | "notEntered"; supplier: string; supplierId: string | null; phone: string | null; gstin: string; billNo: string; date: string; purchaseId: string | null; expenseId: string | null; ownPaise: number | null; portalPaise: number | null; taxablePaise: number }
export interface Check2b { at: string; by: string; match: Tile; differs: Tile; notFiled: Tile; notEntered: Tile; otherMonth: Tile; look: Look[]; matched: { gstin: string; supplier: string; bills: number; gstPaise: number }[]; portalMatch: Heads; portalDiffers: Heads; returnedPaise: number; supplierNotesPaise?: number; noItcPaise?: number; toPayPaise: number; creditLeftPaise: number; morePaise: number }
export interface CaPack {
  month: string; from: string; to: string; garage: { name: string; gstin: string | null; gstType: string };
  purchases: CaPurchase[]; payments: CaPayment[]; returns: CaReturn[]; expenses: CaExpense[]; salaries: CaSalary[]; advances: CaAdvance[]; cash?: CaCash[]; payHidden: boolean;
  fixes: { noGstin: { supplierId: string; name: string; bills: number; totalPaise: number; taxPaise: number }[]; noHsn: { id: string; name: string }[]; noPhoto: { id: string; no: string; supplier: string; totalPaise: number }[] };
  status: { gstr1At: string | null; closedAt: string | null; packAt: string | null; prevMonth: string; prevClosedAt: string | null };
  ca: { name: string; email: string }; check: Check2b | null;
}
export interface ExportLogRow { at: string; month: string; formats: string[]; by: string; sentTo?: string }
/** `noItc`: the portal says this GST cannot be claimed. `note`: a credit note of the supplier, not a bill. */
export interface PortalRow extends Heads { gstin: string; name: string; billNo: string; date: string; taxablePaise: number; noItc?: boolean; note?: boolean }
export const taxOf = (h: Heads) => h.cgstPaise + h.sgstPaise + h.igstPaise;
