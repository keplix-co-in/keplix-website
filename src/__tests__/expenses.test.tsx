import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderAs } from "@/test/renderAs";
import { todayIST } from "@/lib/dates";
import Cash from "@/app/app/cash/page";
import { Expenses } from "@/components/finance/Expenses";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/cash", useSearchParams: () => new URLSearchParams() }));
beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const today = todayIST();
const exp = { id: "e1", categoryId: "c1", category: { id: "c1", name: "Rent" }, amountPaise: 90000, paidFrom: "cash", paidTo: "Sharma", note: null, date: `${today}T00:00:00.000Z` };
const req = { id: "r1", at: `${today}T05:00:00.000Z`, by: "Mohan", categoryId: "c2", amountPaise: 700000, paidFrom: "upi", date: today };
const DATA: [RegExp, unknown][] = [
  [/^DELETE \/expenses\/e1$/, {}],
  [/^POST \/expenses\/requests\/r1\/decide$/, { approved: true, expense: null }],
  [/^POST \/expense-categories$/, { category: { id: "c9", name: "Water" } }],
  [/^POST \/expenses$/, { expense: { id: "e2" } }],
  [/^GET \/expenses\/requests$/, { requests: [req] }],
  [/^GET \/expense-categories$/, { categories: [{ id: "c1", name: "Rent" }, { id: "c2", name: "Tools" }] }],
  [/^GET \/expenses\?/, { expenses: [exp], totalPaise: 90000, approvalLimitPaise: 500000 }],
];
const MANAGER = ["expenses.view", "expenses.create"];
const OWNER = [...MANAGER, "roles.manage", "cash.close", "money.view"];
const type = (l: string, v: string) => fireEvent.change(screen.getByLabelText(l), { target: { value: v } });
const fill = async (cat: string, amt: string) => { await screen.findByRole("option", { name: "Rent" }); type("What for", cat); type("Amount (₹)", amt); };

describe("Expenses", () => {
  it("the manager gets only the expenses part: no drawer, no takings, and no call for them", async () => {
    const { calls } = renderAs(<Cash />, MANAGER, { data: DATA });
    await screen.findByText("Total expenses");
    expect(screen.queryByText("1. Cash in the drawer")).toBeNull();
    expect(screen.queryByText("This day in one line")).toBeNull();
    expect(calls.some((c) => /^\/(cash|daybook)/.test(c))).toBe(false);
  });
  it("without expenses.view the page is refused and nothing is asked", () => {
    const { calls } = renderAs(<Cash />, ["expenses.create"], { data: DATA });
    expect(calls).toEqual([]);
    expect(screen.queryByText("Add an expense")).toBeNull();
  });
  it("view-only people see the list but no form, delete or approve", async () => {
    renderAs(<Expenses date={today} title="Expenses" />, ["expenses.view"], { data: DATA });
    await screen.findByText("Waiting for the owner’s OK");
    for (const n of ["Add expense", "Approve", "Reject", "Delete Rent ₹900"]) expect(screen.queryByRole("button", { name: n })).toBeNull();
  });
  it("saves in paise for the chosen day and clears the form", async () => {
    const { reqs } = renderAs(<Expenses date={today} title="Expenses" />, MANAGER, { data: DATA });
    await fill("c1", "120.50"); type("Paid from", "upi"); type("Paid to (optional)", " Chai wala ");
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/^Saved ₹120\.50/));
    expect(reqs.find((r) => r.method === "POST")).toMatchObject({ path: "/expenses", body: { categoryId: "c1", amountPaise: 12050, paidFrom: "upi", paidTo: "Chai wala", date: today } });
    expect((screen.getByLabelText("Amount (₹)") as HTMLInputElement).value).toBe("");
  });
  it("above the limit the manager is told first, and the answer says it waits for the owner", async () => {
    renderAs(<Expenses date={today} title="Expenses" />, MANAGER, { data: [[/^POST \/expenses$/, { pendingApproval: { requestId: "r2" } }], ...DATA] });
    await screen.findByText("Total expenses");
    await fill("c1", "5000"); expect(screen.queryByText(/has to approve it first/)).toBeNull();
    type("Amount (₹)", "5001"); expect(screen.getByText(/has to approve it first/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/is sent to the owner/));
  });
  it("a new type is made once, then used, even when the save fails and is tried again", async () => {
    const { reqs } = renderAs(<Expenses date={today} title="Expenses" />, MANAGER, { data: [[/^GET \/expense-categories$/, { categories: [{ id: "c1", name: "Rent" }, { id: "c9", name: "Water" }] }], ...DATA], fail: [[/^POST \/expenses$/, 500]] });
    await fill("__new", "50"); type("Name of the new type", "Water");
    const save = () => fireEvent.click(screen.getByRole("button", { name: "Add expense" }));
    save(); await waitFor(() => expect(reqs.filter((r) => r.method === "POST" && r.path === "/expenses")).toHaveLength(1));
    await waitFor(() => expect((screen.getByRole("button", { name: "Add expense" }) as HTMLButtonElement).disabled).toBe(false));
    save(); await waitFor(() => expect(reqs.filter((r) => r.method === "POST" && r.path === "/expenses")).toHaveLength(2));
    expect(reqs.filter((r) => r.path === "/expense-categories" && r.method === "POST")).toHaveLength(1);
    expect(reqs.at(-1)?.body ?? reqs.filter((r) => r.path === "/expenses").at(-1)?.body).toMatchObject({ categoryId: "c9" });
  });
  it("a closed day takes no cash expense and offers no delete", async () => {
    renderAs(<Expenses date={today} title="Expenses" closed />, OWNER, { data: DATA });
    await fill("c1", "50"); const b = () => screen.getByRole("button", { name: "Add expense" }) as HTMLButtonElement;
    expect(b().disabled).toBe(true); expect(screen.getByText(/cash is closed/)).toBeTruthy();
    type("Paid from", "bank"); expect(b().disabled).toBe(false);
    expect(screen.queryByRole("button", { name: /^Delete/ })).toBeNull();
  });
  it("delete asks first; an older day has no delete", async () => {
    const { reqs, unmount } = renderAs(<Expenses date={today} title="Expenses" />, MANAGER, { data: DATA });
    fireEvent.click(await screen.findByRole("button", { name: /^Delete Rent/ }));
    expect(reqs.some((r) => r.method === "DELETE")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Yes, delete" }));
    await waitFor(() => expect(reqs.some((r) => r.method === "DELETE" && r.path === "/expenses/e1")).toBe(true));
    unmount();
    renderAs(<Expenses date="2026-12-01" title="Expenses" />, MANAGER, { data: [[/^GET \/expenses\?/, { expenses: [{ ...exp, date: "2026-12-01T00:00:00.000Z" }], totalPaise: 90000 }], ...DATA] });
    await screen.findByText("Total expenses");
    expect(screen.queryByRole("button", { name: /^Delete/ })).toBeNull();
  });
  it("only the owner answers the waiting ones", async () => {
    const { reqs } = renderAs(<Expenses date={today} title="Expenses" />, OWNER, { data: DATA });
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    await waitFor(() => expect(reqs.find((r) => r.path === "/expenses/requests/r1/decide")?.body).toEqual({ approve: true }));
  });
});
