import { tk, translate } from "@/lib/i18n";
import type { AuditRow } from "@/lib/team";
import { formatPaise } from "@/lib/money";
import { PLAN_NAMES } from "@/lib/plans";

/** Words for the audit log. The server stores codes (an action, a field, a status); this turns them into plain words. */
export const ACTION_LABELS: Record<string, string> = {
  "estimate.discount": tk("Gave a discount"), "bill.cancel": tk("Cancelled a bill"), "payment.confirm": tk("Confirmed UPI payment"), "payment.reject": tk("Rejected a UPI payment"), "payment.note": tk("Added a note to a payment"),
  "role.update": tk("Changed a role permission"), "role.create": tk("Created a role"), "role.delete": tk("Deleted a role"), "role.reset": tk("Reset a role to its preset"),
  "staff.create": tk("Added a staff member"), "staff.role_change": tk("Changed someone's role"), "staff.active_change": tk("Changed someone's access"), "staff.profile_change": tk("Changed pay or details"),
  "garage.edit": tk("Changed the garage profile"), "settings.invoice.edit": tk("Changed invoice settings"), "settings.payment.edit": tk("Changed payment settings"), "settings.jobs.edit": tk("Changed job settings"), "settings.security.edit": tk("Changed security settings"), "settings.data.edit": tk("Changed data settings"), "settings.integrations.edit": tk("Changed integrations"), "settings.branches.edit": tk("Changed branches"), "privacy.export": tk("Exported a customer's data"), "privacy.erase": tk("Erased a customer's details"), "customer.import": tk("Imported customers"), "garage.bill_number": tk("Changed the next bill number"), "auth.login": tk("Logged in"), "attendance.past_change": tk("Changed a past day's attendance"),
  "cash.close": tk("Closed the day"), "expense.delete": tk("Deleted an expense"), "stock.adjust": tk("Adjusted stock"), "supplier.payment": tk("Paid a supplier"), "supplier.refund": tk("Supplier paid money back"), "purchase.create": tk("Entered a purchase"), "job.advance": tk("Took an advance"),
  "platform.plan": tk("KEPLIX changed your plan"), "platform.trial": tk("KEPLIX extended your trial"), "platform.payment": tk("KEPLIX confirmed your plan payment"), "platform.payment_refused": tk("KEPLIX could not find your plan payment"), "platform.payment_refund": tk("KEPLIX refunded your plan payment"), "platform.refund_declined": tk("KEPLIX declined a plan refund"),
  "settings.plan_payment": tk("Sent a plan payment for checking"), "settings.plan_refund": tk("Asked for a plan refund"),
  "auth.pin_locked": tk("PIN locked after too many wrong tries"), "account.rename": tk("Changed their own name"), "advance.create": tk("Gave a staff advance"), "salary.paid": tk("Paid a salary"), "bill.counter": tk("Made a counter bill"), "bill.credit_note": tk("Made a credit note"),
  "bill.udhaar": tk("Put a bill on udhaar"), "booking.customer_request": tk("A customer asked for a booking"), "cash.adjust": tk("Put in or took out cash"), "cash.deposit": tk("Sent cash to the bank"), "catalogue.service.create": tk("Added a service"), "catalogue.service.update": tk("Changed a service"),
  "customer.create": tk("Added a customer"), "customer.edit": tk("Changed a customer's details"), "customer.merge": tk("Joined two customer records"), "customer.statement": tk("Made a customer statement"), "estimate.customer_answer": tk("The customer answered an estimate"), "expense.meta": tk("Added GST to an expense"),
  "expense.request": tk("Asked for an expense"), "expense.decision": tk("Answered an expense request"), "export.ca": tk("Changed the CA's details"), "export.download": tk("Downloaded an export"), "export.share": tk("Shared an export"), "export.month": tk("Changed a month's CA details"),
  "export.gstr2b": tk("Added a GSTR-2B file"), "export.tally_ledgers": tk("Changed Tally ledger names"), "job.advance_refund": tk("Returned an advance"), "payment.record": tk("Took a payment"), "payment.reported_by_customer": tk("A customer said they paid"), "payment.reverse": tk("Reversed a payment"),
  "photos.expired": tk("Old photos were removed"), "purchase.cancel": tk("Cancelled a purchase"), "purchase.return": tk("Returned parts to a supplier"), "review.customer_sent": tk("A customer sent a review"), "staff.invite": tk("Sent a staff invite"), "staff.invite_locked": tk("Invite locked after too many wrong tries"),
  "staff.invite_revoked": tk("Cancelled a staff invite"), "staff.joined": tk("Joined the garage"), "staff.pin_reset": tk("Reset someone's PIN"), "staff.override": tk("Changed one person's permission"), "udhaar.opening": tk("Added an old balance"), "udhaar.receive": tk("Took an udhaar payment"),
  "udhaar.writeoff": tk("Wrote off udhaar"), "udhaar.settings": tk("Changed udhaar settings"), "udhaar.limit": tk("Changed an udhaar limit"), "udhaar.remind": tk("Sent an udhaar reminder"), "udhaar.promise": tk("Noted a promise to pay"), "vehicle.move": tk("Moved a vehicle to another customer"),
  "settings.onboarding.edit": tk("Changed the setup steps"), "booking.edit": tk("Changed booking settings"), "incentives.edit": tk("Changed incentive rules"), "crm.segments.edit": tk("Changed customer groups"), "crm.complaints.edit": tk("Updated complaints"), "crm.reviews.edit": tk("Updated reviews"),
  "crm.reminderRules.edit": tk("Changed reminder rules"), "crm.vehicleDocs.edit": tk("Changed vehicle document dates"), "crm.merge.edit": tk("Marked two customers as different people"),
};
const FIELD: Record<string, string> = {
  upiId: tk("UPI ID"), name: tk("Name"), phone: tk("Phone"), gstType: tk("GST type"), gstin: tk("GSTIN"), invoicePrefix: tk("Prefix"), nextBillNumber: tk("Next bill"), status: tk("Status"), active: tk("Access"), permissions: tk("Permissions"), roleId: tk("Role"), discountPaise: tk("Discount"), salaryPaise: tk("Salary"), title: tk("Title"), plan: tk("Plan"), trialEndsAt: tk("Trial ends"), planEndsAt: tk("Plan ends"), amountPaise: tk("Amount"), utr: tk("UTR"), paymentId: tk("Razorpay payment"), ref: tk("Reference"), reason: tk("Reason"),
  "roleKey": tk("Role"), "date": tk("Date"), "month": tk("Month"), "note": tk("Note"), "method": tk("Method"), "mode": tk("Method"),
  "payMode": tk("Method"), "advanceMode": tk("Method"), "paidFrom": tk("Paid from"), "paidTo": tk("Paid to"), "netPaise": tk("Net pay"), "totalPaise": tk("Total"),
  "paidPaise": tk("Paid"), "payablePaise": tk("To pay"), "supplierOwesPaise": tk("Supplier owes"), "creditUsedPaise": tk("Credit used"), "creditPaise": tk("Credit"), "owedPaise": tk("Owed"),
  "openingPaise": tk("Opening balance"), "advancePaise": tk("Advance"), "limitPaise": tk("Limit"), "gstPaise": tk("GST"), "grossPaise": tk("Pay before cuts"), "igstPaise": tk("IGST"),
  "cgstPaise": tk("CGST"), "sgstPaise": tk("SGST"), "no": tk("Number"), "number": tk("Number"), "noteNo": tk("Credit note number"), "billNo": tk("Bill number"),
  "lines": tk("Items"), "items": tk("Items"), "qty": tk("Quantity"), "balanceAfter": tk("Stock left"), "kind": tk("Type"), "type": tk("Type"),
  "slip": tk("Slip number"), "dueDate": tk("Due date"), "promiseBy": tk("Promised by"), "approved": tk("Approved"), "declined": tk("Declined"), "rating": tk("Rating"),
  "service": tk("Service"), "startsAt": tk("Time"), "confirmed": tk("Confirmed"), "interstate": tk("Other state"), "count": tk("Count"), "created": tk("Added"),
  "skipped": tk("Skipped"), "from": tk("From"), "to": tk("To"), "customerName": tk("Customer name"), "salaryType": tk("Pay type"), "overtimeMins": tk("Overtime (minutes)"),
  "channel": tk("Channel"), "formats": tk("Files"), "email": tk("Email"), "bills": tk("Bills"), "photos": tk("Photos"), "keepDays": tk("Days kept"),
  "tries": tk("Wrong tries"), "fails": tk("Wrong tries"), "permission": tk("Permission"), "granted": tk("Allowed"), "differencePaise": tk("Difference"), "countedPaise": tk("Counted"),
};
/** Values we choose ourselves. Only fields in CODED are read through this list, so words a person typed are never changed. */
const VALUE: Record<string, string> = {
  "cash": tk("Cash"), "upi": tk("UPI"), "card": tk("Card"), "bank": tk("Bank"), "udhaar": tk("Udhaar"), "cheque": tk("Cheque"),
  "opening": tk("Opening cash"), "owner_in": tk("Owner put money in"), "owner_out": tk("Owner took money out"), "owner": tk("Owner"), "pending": tk("Pending"), "confirmed": tk("Confirmed"),
  "rejected": tk("Rejected"), "issued": tk("Issued"), "cancelled": tk("Cancelled"), "present": tk("Present"), "absent": tk("Absent"), "half": tk("Half day"),
  "leave": tk("Paid leave"), "weekoff": tk("Weekly off"), "whatsapp": tk("WhatsApp"), "call": tk("Call"), "person": tk("Person"), "company": tk("Company"),
  "monthly": tk("Monthly"), "daily": tk("Daily"), "regular": tk("Regular"), "composition": tk("Composition"), "manager": tk("Manager"), "mechanic": tk("Mechanic"),
  "accountant": tk("Accountant"), "receptionist": tk("Receptionist"),
};
const CODED = new Set(["status", "method", "mode", "payMode", "advanceMode", "paidFrom", "kind", "type", "salaryType", "gstType", "channel", "via", "roleKey"]);
const YES_NO = new Set(["approved", "confirmed", "interstate", "negative", "granted"]);
const ENTITY: Record<string, string> = {
  "PlanPayment": tk("Plan payment"), "User": tk("Their own account"), "StaffAdvance": tk("Staff advance"), "Appointment": tk("Appointment"), "CashAdjustment": tk("Cash in the drawer"), "CashDeposit": tk("Cash to bank"),
  "DailyClosing": tk("Day closing"), "CatalogueService": tk("Service"), "JobEstimate": tk("Estimate"), "Expense": tk("Expense"), "ExpenseRequest": tk("Expense request"), "Export": tk("Export"),
  "Job": tk("Job"), "JobPhoto": tk("Photos"), "PurchaseBill": tk("Purchase bill"), "Supplier": tk("Supplier"), "SupplierPayment": tk("Supplier payment"), "SalaryPayment": tk("Salary"),
  "Part": tk("Part"), "Vehicle": tk("Vehicle"),
};
const SETTING: Record<string, string> = {
  "settings.invoice": tk("Invoice settings"), "settings.payment": tk("Payment settings"), "settings.jobs": tk("Job settings"), "settings.security": tk("Security settings"), "settings.data": tk("Data settings"), "settings.integrations": tk("Integrations"),
  "settings.branches": tk("Branches"), "settings.onboarding": tk("Setup steps"), "booking": tk("Booking settings"), "incentives": tk("Incentives"), "crm.segments": tk("Customer groups"), "crm.complaints": tk("Complaints"),
  "crm.reviews": tk("Reviews"), "crm.reminderRules": tk("Reminder rules"), "crm.vehicleDocs": tk("Vehicle documents"), "crm.merge": tk("Customer records"),
};
/** Texts the server sends whole as what an entry was about. */
const TARGETS: Set<string> = new Set([tk("Garage profile"), tk("Customer"), tk("Customer import"), tk("Role"), tk("Staff member"), tk("Bill"), tk("Payment"), tk("Attendance")]);

export const byWhom = (r: AuditRow) => r.actor?.name ?? (r.action.startsWith("platform.") ? "KEPLIX" : null);
export const sentence = (a: string) => ACTION_LABELS[a] ?? a.replace(/[._]/g, " ").replace(/^./, (c) => c.toUpperCase());
/** Screen text is translated through `tr`; the CSV export leaves it out and stays English. */
type Tr = (en: string, vars?: Record<string, string | number>) => string;
const english: Tr = (en, vars) => translate("en", en, vars);
/** Record ids mean nothing to a garage. A UPI ID is not one of them. */
const isId = (k: string) => k !== "upiId" && (k === "id" || k === "merged" || /[a-z]Ids?$/.test(k));
/** A field with no words yet: "someNewField" reads "Some new field". */
const fieldName = (k: string) => FIELD[k] ?? k.replace(/Paise$/, "").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, (_, x: string, y: string) => `${x} ${y.toLowerCase()}`).replace(/^./, (c) => c.toUpperCase());
const val = (k: string, v: unknown, tr: Tr): string => {
  if (v === null || v === undefined || v === "") return tr("none");
  if (/paise$/i.test(k) && typeof v === "number") return formatPaise(v);
  if (k === "plan" && typeof v === "string") return tr(PLAN_NAMES[v] ?? v);
  if (CODED.has(k) && typeof v === "string") return VALUE[v] ? tr(VALUE[v]) : v;
  if (typeof v === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(v)) return new Date(v).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata", ...(k === "startsAt" ? { hour: "numeric", minute: "2-digit", hour12: true } : {}) });
  if (typeof v === "boolean") return YES_NO.has(k) ? (v ? tr("Yes") : tr("No")) : v ? tr("On") : tr("Off");
  if (Array.isArray(v)) return v.length === 1 ? tr("1 item") : tr("{a} items", { a: v.length });
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
};
/** Changed fields only. One field shows just the values, several show "Field: value". A side with no record at all (something new, or removed) is left blank, not a row of "none". */
export function change(r: AuditRow, tr: Tr = english): { before: string; after: string } | null {
  const b = (r.before && typeof r.before === "object" ? r.before : {}) as Record<string, unknown>;
  const a = (r.after && typeof r.after === "object" ? r.after : {}) as Record<string, unknown>;
  const all = Array.from(new Set([...Object.keys(b), ...Object.keys(a)])).filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]));
  if (all.length === 0) return null;
  const keys = all.filter((k) => !isId(k));
  if (keys.length === 0) return { before: "", after: "" }; // something changed, but only an id we do not show
  const noBefore = Object.keys(b).length === 0, noAfter = Object.keys(a).length === 0;
  if (keys.length === 1 && keys[0] !== "permissions") return { before: noBefore ? "" : val(keys[0]!, b[keys[0]!], tr), after: noAfter ? "" : val(keys[0]!, a[keys[0]!], tr) };
  if (keys.length === 1) {
    const bp = (b.permissions as string[] | undefined) ?? [], ap = (a.permissions as string[] | undefined) ?? [];
    const added = ap.filter((p) => !bp.includes(p)), removed = bp.filter((p) => !ap.includes(p));
    return { before: removed.length ? `${tr("Off")}: ${removed.join(", ")}` : tr("No change"), after: added.length ? `${tr("On")}: ${added.join(", ")}` : tr("No change") };
  }
  const f = (o: Record<string, unknown>) => keys.map((k) => `${tr(fieldName(k))}: ${val(k, o[k], tr)}`).join(", ");
  return { before: noBefore ? "" : f(b), after: noAfter ? "" : f(a) };
}
/** What the entry was about. The server falls back to a table name and part of an id, which means nothing to a garage. */
export function about(r: AuditRow, tr: Tr = english): string {
  const t = r.target;
  if (r.entity === "GarageSetting") { const s = SETTING[r.entityId]; return s ? tr(s) : t; }
  if (r.entity === "Membership") return t === "Staff member" ? tr(t) : t; // otherwise a person's own name
  if (TARGETS.has(t)) return tr(t);
  if (r.entity === "Role") return t.endsWith(" role") ? tr("{a} role", { a: t.slice(0, -5) }) : t;
  if (r.entity === "Bill" && t.startsWith("Bill ")) return tr("Bill {a}", { a: t.slice(5) });
  if (r.entity === "Payment" && t.startsWith("UTR ")) return tr("UTR {a}", { a: t.slice(4) });
  if (r.entity === "Attendance" && t.startsWith("Attendance ")) return tr("Attendance {a}", { a: t.slice(11) });
  const word = ENTITY[r.entity] ?? (t.startsWith("PlanPayment") ? ENTITY.PlanPayment : undefined);
  if (!word) return t;
  return /^\d{4}-\d\d(-\d\d)?$/.test(r.entityId) ? `${tr(word)} ${r.entityId}` : tr(word); // a month or a day is worth showing
}
