import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import * as F from "./helpers-reports";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
const perms = vi.hoisted(() => ({ list: [] as string[], role: "owner" }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => (p: string | string[]) => (Array.isArray(p) ? p : [p]).some((x) => perms.list.includes(x)),
  useMe: () => ({ data: { permissions: perms.list, user: { name: "T" }, role: { name: "R", key: perms.role }, garage: { name: "Test Garage" } } }),
}));
const a = vi.hoisted(() => ({ jobsReport: vi.fn(), stockReport: vi.fn(), salesReport: vi.fn(), ageingReport: vi.fn() }));
const t = vi.hoisted(() => ({ kept: vi.fn(), profit: vi.fn(), customers: vi.fn() }));
const c = vi.hoisted(() => ({ reviews: vi.fn(), complaints: vi.fn(), reminders: vi.fn() }));
const p = vi.hoisted(() => ({ saveExcel: vi.fn(), savePdf: vi.fn(() => true) }));
vi.mock("@/lib/api", async (o) => ({ ...(await o<typeof import("@/lib/api")>()), api: a }));
vi.mock("@/lib/team2", async (o) => ({ ...(await o<typeof import("@/lib/team2")>()), team2: t }));
vi.mock("@/lib/groupE", async (o) => ({ ...(await o<typeof import("@/lib/groupE")>()), apiC: c }));
vi.mock("@/lib/reportPrint", async (o) => ({ ...(await o<typeof import("@/lib/reportPrint")>()), ...p }));

import Reports from "@/app/app/reports/page";

const ROLES = {
  owner: ["reports.view", "money.view", "jobs.view_all", "stock.edit", "stock.costs", "udhaar.view", "appointments.manage"],
  accountant: ["reports.view", "money.view", "stock.costs", "udhaar.view"],
  manager: ["jobs.view_all", "stock.edit", "udhaar.view", "expenses.view", "attendance.manage", "appointments.manage"],
  receptionist: ["jobs.view_all", "appointments.manage", "stock.view"],
  mechanic: ["stock.view"],
};
const open = (role: keyof typeof ROLES) => { perms.role = role; perms.list = ROLES[role]; return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Reports /></QueryClientProvider>); };
const nav = () => [...screen.getByRole("navigation", { name: "Parts of this page" }).querySelectorAll("a")].map((x) => x.textContent);

beforeEach(() => {
  cleanup(); vi.clearAllMocks(); p.savePdf.mockReturnValue(true);
  a.jobsReport.mockResolvedValue(F.jobs); a.salesReport.mockResolvedValue(F.sales); a.ageingReport.mockResolvedValue(F.ageing); a.stockReport.mockImplementation(async () => (perms.role === "manager" ? F.stockNoMoney : F.stock));
  t.kept.mockResolvedValue(F.kept); t.profit.mockResolvedValue({ rows: F.low }); t.customers.mockResolvedValue(F.customers);
  c.reviews.mockResolvedValue({ tiles: { avg: 4.5, received: 6 } }); c.complaints.mockResolvedValue({ tiles: {}, rows: [] }); c.reminders.mockResolvedValue({ tiles: { overdue: 1, week: 2 }, rows: [] });
});

describe("one-page Reports: what each role sees", () => {
  it("owner: every part, with jobs that earned the least", async () => {
    open("owner");
    expect(nav()).toEqual(["Profit", "Sales", "Udhaar", "Jobs and mechanics", "Stock", "Customers"]);
    expect(await screen.findByText("Jobs that earned the least")).toBeInTheDocument();
    expect(await screen.findByText("Money lying in stock")).toBeInTheDocument();
    expect(document.body.textContent).toMatch(/₹1,20,000/);
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
  });
  it("accountant: all money, but profit per job is never asked for", async () => {
    open("accountant");
    expect(await screen.findByText("Profit each month")).toBeInTheDocument();
    expect(screen.queryByText("Jobs that earned the least")).not.toBeInTheDocument();
    expect(t.profit).not.toHaveBeenCalled(); expect(c.reviews).not.toHaveBeenCalled();
  });
  it("manager: jobs and stock only, no rupee sign, and no money report is asked for", async () => {
    open("manager");
    expect(nav()).toEqual(["Jobs and mechanics", "Stock"]);
    expect(await screen.findByText("Brake pad")).toBeInTheDocument();
    expect(await screen.findByText("Open right now")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/₹/);
    for (const f of [t.kept, t.profit, t.customers, a.salesReport, a.ageingReport]) expect(f).not.toHaveBeenCalled();
  });
  it.each(["receptionist", "mechanic"] as const)("%s: refused, nothing is asked for", (role) => {
    open(role);
    expect(screen.getByText(/View reports/)).toBeInTheDocument();
    for (const f of [t.kept, a.jobsReport, a.stockReport, a.salesReport]) expect(f).not.toHaveBeenCalled();
  });
});

describe("one-page Reports: download", () => {
  it("one Download button with Excel and PDF, and no button for the CA", async () => {
    open("owner");
    const b = await screen.findByRole("button", { name: "Download" });
    await waitFor(() => expect(b).toBeEnabled());
    expect(document.body.textContent).not.toMatch(/Send to CA|Export for CA/);
    fireEvent.click(b); expect(p.saveExcel).toHaveBeenCalledTimes(1);
    expect(p.saveExcel.mock.calls[0]![0].sheets.map((s: { name: string }) => s.name)).toEqual(["Summary", "Profit", "Sales", "Udhaar", "Jobs and mechanics", "Stock", "Customers"]);
    fireEvent.click(screen.getByRole("button", { name: /File type/ }));
    fireEvent.click(screen.getByText("PDF")); fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(p.savePdf).toHaveBeenCalledTimes(1); expect(p.saveExcel).toHaveBeenCalledTimes(1);
  });
  it("the manager's file has no money in it", async () => {
    open("manager");
    const b = await screen.findByRole("button", { name: "Download" }); await waitFor(() => expect(b).toBeEnabled()); fireEvent.click(b);
    const book = p.saveExcel.mock.calls[0]![0];
    expect(book.sheets.map((s: { name: string }) => s.name)).toEqual(["Summary", "Jobs and mechanics", "Stock"]);
    expect(book.sheets.flatMap((s: { tables: { cols: { kind: string }[] }[] }) => s.tables.flatMap((x) => x.cols)).filter((x: { kind: string }) => x.kind === "money")).toEqual([]);
  });
  it("when one report fails the others still show, and the file waits", async () => {
    a.salesReport.mockRejectedValue(new Error("x")); open("owner");
    expect(await screen.findByText("Profit each month")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Try again/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
  });
});
