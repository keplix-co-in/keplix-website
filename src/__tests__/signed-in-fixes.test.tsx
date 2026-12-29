import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderAs, type RenderOpts } from "@/test/renderAs";
import { translate } from "@/lib/i18n";
import { serverText } from "@/lib/serverText";
import GroupsPage from "@/app/app/customers/groups/page";
import PlanPage from "@/app/app/settings/plan/page";
import { Topbar } from "@/components/shell/Topbar";
import PrintPage from "@/app/app/jobs/[id]/print/page";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/app", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

describe("faults found in the signed-in check of 29 Dec 2026", () => {
  it("a deleted group is closed and its people are not asked for again", async () => {
    const own = { key: "g_1", name: "My group", rule: "Owes us money", count: 2, builtin: false };
    const data: [RegExp, unknown][] = [[/DELETE .*segments\/g_1/, { ok: true }], [/segments\/g_1\/members/, { members: [], customers: [] }], [/GET .*\/segments$/, { canEdit: true, fields: [], groups: [own] }]];
    let r!: ReturnType<typeof renderAs>;
    await act(async () => { r = renderAs(<GroupsPage />, ["appointments.manage"], { data, roleKey: "owner" }); });
    fireEvent.click(await screen.findByRole("button", { name: /My group/ }));
    const del = await screen.findByRole("button", { name: "Delete group" });
    await waitFor(() => expect(r.calls.filter((c) => c.endsWith("/g_1/members"))).toHaveLength(1));
    data[2] = [/GET .*\/segments$/, { canEdit: true, fields: [], groups: [] }];
    fireEvent.click(del);
    await waitFor(() => expect(screen.queryByText("My group")).toBeNull());
    expect(r.calls.filter((c) => c.endsWith("/g_1/members"))).toHaveLength(1);
  });

  it("a trial with a plan but no end date does not say it is paid until a dash", async () => {
    const plan = { plan: "business", planName: "Free trial", trialDaysLeft: 12, onTrial: true, ended: false, planEndsAt: null, checking: null, pay: { ready: true, gstRate: 18 }, payments: [], plans: [], usage: { logins: 1, loginLimit: null, jobs: 0, jobLimit: null } };
    await act(async () => { renderAs(<PlanPage />, ["roles.manage", "garage.edit", "plan.manage"], { roleKey: "owner", data: [[/plan/, plan]] }); });
    expect(await screen.findByText(/12 days left\. No payment is taken/)).toBeTruthy();
    expect(document.body.textContent).not.toContain("until —");
  });

  it("the reason two customers look the same is in Hindi", () => {
    const hi = (s: string, v?: Record<string, string | number | null | undefined>) => translate("hi", s, v);
    expect(serverText(hi, "Same phone 9811022457")).toMatch(/9811022457/); expect(serverText(hi, "Same phone 9811022457")).not.toMatch(/Same/);
    expect(serverText(hi, "Similar name, different phones")).not.toMatch(/Similar/);
  });

  const paper = { job: { id: "j1", number: 6, createdAt: "2026-12-29T05:00:00Z", customer: { name: "Asha" }, vehicle: { plate: "UP14AB1234" }, complaints: [] }, checkIn: {}, lines: [], work: [], estimatePaise: 638000, photosTaken: 0, garage: { name: "Test Garage" } };
  const print = async (perms: string[], opts: RenderOpts) => { await act(async () => { renderAs(<PrintPage params={Promise.resolve({ id: "j1" })} />, perms, opts); }); await screen.findByText("Marks list"); };
  it("a job card printed by someone who may not open the job never says the estimate is not made", async () => {
    await print(["bills.view", "money.view"], { data: [[/jobs\/j1\/print/, paper]], fail: [[/^\/jobs\/j1$/, 403]] });
    expect(screen.queryByText(/Not made yet/)).toBeNull();
  });
  it("still says so when the job really has no lines", async () => {
    await print(["jobs.view_all", "jobs.prices"], { data: [[/jobs\/j1\/print/, paper], [/^\/jobs\/j1$/, { job: { ...paper.job, lines: [] } }]] });
    expect(await screen.findByText(/Not made yet/)).toBeTruthy();
  });

  it("the search bar is not printed on a bill or job card", async () => {
    await act(async () => { renderAs(<Topbar canNewJob placeholder="Search" />, ["jobs.create"], { roleKey: "owner" }); });
    expect(screen.getByRole("search").parentElement!.className).toContain("print:hidden");
  });

  it("no printed paper keeps its own heading in a <header>, which the print rule hides", async () => {
    const { readFileSync } = await import("node:fs");
    for (const f of ["bills/[id]/print", "bills/[id]/receipt", "customers/[id]/statement", "jobs/[id]/gatepass", "jobs/[id]/print"]) {
      const s = readFileSync(`src/app/app/${f}/page.tsx`, "utf8");
      expect(s, f).toContain("@media print{aside,header,nav"); expect(s, f).not.toMatch(/<header /);
    }
  });
});
