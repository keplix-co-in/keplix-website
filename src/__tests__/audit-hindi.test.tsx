import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
import { renderAs } from "@/test/renderAs";
import { about, ACTION_LABELS, change, sentence } from "@/lib/auditText";
import { serverText } from "@/lib/serverText";
import { translate } from "@/lib/i18n";
import type { AuditRow } from "@/lib/team";
import Audit from "@/app/app/audit/page";

const hi = (en: string, vars?: Record<string, string | number | null | undefined>) => translate("hi", en, vars);
const row = (r: Partial<AuditRow>): AuditRow => ({ id: "1", action: "x", entity: "Job", entityId: "cmabc3f2abc", target: "Job 3f2abc", createdAt: "2026-12-22T06:00:00.000Z", actor: null, ...r });
afterEach(() => localStorage.clear());

// Every action the server writes today. Add the new one here and in auditText.ts when the server gets one.
const ACTIONS = `account.rename advance.create attendance.past_change auth.login auth.pin_locked bill.cancel bill.counter bill.credit_note bill.udhaar booking.customer_request booking.edit
cash.adjust cash.close cash.deposit catalogue.service.create catalogue.service.update crm.complaints.edit crm.merge.edit crm.reminderRules.edit crm.reviews.edit crm.segments.edit crm.vehicleDocs.edit
customer.create customer.edit customer.import customer.merge customer.statement estimate.customer_answer estimate.discount expense.decision expense.delete expense.meta expense.request
export.ca export.download export.gstr2b export.month export.share export.tally_ledgers garage.bill_number garage.edit incentives.edit job.advance job.advance_refund
payment.confirm payment.note payment.record payment.reject payment.reported_by_customer payment.reverse photos.expired privacy.erase privacy.export purchase.cancel purchase.create purchase.return
review.customer_sent role.create role.delete role.reset role.update salary.paid settings.data.edit settings.onboarding.edit settings.plan_payment settings.plan_refund
staff.active_change staff.create staff.invite staff.invite_locked staff.invite_revoked staff.joined staff.override staff.pin_reset staff.profile_change staff.role_change stock.adjust supplier.payment supplier.refund
udhaar.limit udhaar.opening udhaar.promise udhaar.receive udhaar.remind udhaar.settings udhaar.writeoff vehicle.move`.split(/\s+/);

it("every action has plain words, in English and Hindi", () => {
  expect(ACTIONS.filter((a) => !ACTION_LABELS[a])).toEqual([]);
  expect(ACTIONS.filter((a) => hi(sentence(a)) === sentence(a))).toEqual([]);
});

it("record ids are never shown", () => {
  expect(change(row({ after: { supplierId: "cm1", lines: 2, amountPaise: 5000 } }))!.after).toMatch(/^Items: 2, Amount: .*50/);
  expect(change(row({ before: { roleId: "cm1" }, after: { roleId: "cm2" } }))).toEqual({ before: "", after: "" });
  expect(change(row({ after: { upiId: "a@upi" } }))!.after).toBe("a@upi");
  expect(change(row({ after: {} }))).toBeNull();
});

it("codes are read out, a person's own words are not changed", () => {
  expect(change(row({ after: { method: "cash", kind: "owner_in", approved: true, note: "cash" } }), hi)!.after).toBe("तरीक़ा: कैश, प्रकार: मालिक ने पैसा डाला, मंज़ूर: हाँ, नोट: cash");
  expect(change(row({ after: { someNewField: 1, qty: 2 } }))!.after).toBe("Some new field: 1, Quantity: 2");
});

it("says what the entry was about without a table name or half an id", () => {
  expect(about(row({ entity: "JobEstimate", target: "JobEstimate 3f2abc" }))).toBe("Estimate");
  expect(about(row({ entity: "Export", entityId: "2026-12", target: "Export 026-12" }), hi)).toBe("एक्सपोर्ट 2026-12");
  expect(about(row({ entity: "GarageSetting", entityId: "crm.segments", target: "Crm.segments settings" }), hi)).toBe("ग्राहक ग्रुप");
  expect(about(row({ entity: "Bill", target: "Bill 12" }), hi)).toBe("बिल 12");
  expect(about(row({ entity: "Role", target: "Helper role" }), hi)).toBe("Helper रोल");
  expect(about(row({ entity: "Membership", target: "Customer" }), hi)).toBe("Customer"); // a person's name stays
  expect(about(row({ entity: "Brandnew", target: "Brandnew 123456" }))).toBe("Brandnew 123456");
});

it("the audit page reads in Hindi", async () => {
  localStorage.setItem("keplix.lang", "hi");
  renderAs(<Audit />, ["audit.view"], { roleKey: "owner", data: [[/audit/, { total: 1, people: [], logs: [row({ action: "cash.deposit", entity: "CashDeposit", entityId: "2026-12-22", target: "CashDeposit -12-22", after: { amountPaise: 50000, slip: "S1" } })] }]] });
  expect(await screen.findByText("कैश बैंक भेजा")).toBeInTheDocument();
  expect(screen.getByText("बैंक भेजा कैश 2026-12-22")).toBeInTheDocument();
});

it("daily hisab entries read in Hindi, names stay as they are", () => {
  for (const [en, want] of [["Bill #7", "बिल #7"], ["Advance, J-12", "एडवांस, J-12"], ["Advance returned, J-12", "एडवांस वापस, J-12"], ["Money back from Sharma Parts", "Sharma Parts से पैसे वापस"], ["Sharma Parts", "Sharma Parts"]]) expect(serverText(hi, en)).toBe(want);
  for (const en of ["Owner put money in", "Owner took money out", "Expense", "Opening cash", "Sent to bank"]) expect(serverText(hi, en)).not.toBe(en);
});
