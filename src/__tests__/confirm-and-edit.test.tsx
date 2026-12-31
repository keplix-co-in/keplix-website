import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { api, ApiError } from "@/lib/api";
import CustomerPage from "@/app/app/customers/[id]/page";
import QuickJob from "@/app/app/jobs/quick/page";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), usePathname: () => "/app", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
afterEach(() => vi.restoreAllMocks());

const resp = (status: number, body: unknown) => ({ ok: status < 400, status, statusText: "", text: async () => JSON.stringify(body) });
it("a question from the server: Yes sends it again with confirm, No sends nothing more", async () => {
  const f = vi.fn(async (_u: string, i?: RequestInit) => JSON.parse(String(i?.body)).confirm ? resp(201, { line: { id: "l1" } }) : resp(409, { error: { code: "CONFIRM_NEEDED", message: "Same again?" } }));
  vi.stubGlobal("fetch", f);
  const ask = vi.spyOn(window, "confirm").mockReturnValue(true);
  await api.addLine("j1", { kind: "labour", name: "Service", qty: 1, unitPaise: 100 });
  expect(ask).toHaveBeenCalledTimes(1); expect(f).toHaveBeenCalledTimes(2);
  ask.mockReturnValue(false);
  await expect(api.addLine("j1", { kind: "labour", name: "Service", qty: 1, unitPaise: 100 })).rejects.toBeInstanceOf(ApiError);
  expect(f).toHaveBeenCalledTimes(3);
});

const ready = Object.assign(Promise.resolve({ id: "c1" }), { status: "fulfilled", value: { id: "c1" } });
const cust = { id: "c1", name: "Raj", phone: "9811022457", city: "Pune", type: "person", since: "2026-01-01", visitCount: 0, vehicles: [], jobs: [], bills: [] };
it("editing a customer sends only the changed box, with what was seen before", async () => {
  let r!: ReturnType<typeof renderAs>;
  await act(async () => { r = renderAs(<CustomerPage params={ready} />, ["customers.view", "customers.edit", "customers.phone"], { data: [[/PATCH .*\/customers\/c1/, { customer: cust }], [/\/customers\/c1$/, { customer: cust }]] }); });
  fireEvent.click((await screen.findAllByRole("button", { name: /^Edit/ }))[0]);
  fireEvent.change(screen.getByDisplayValue("Pune"), { target: { value: "Nashik" } });
  fireEvent.click(screen.getAllByRole("button", { name: /^Save/ })[0]);
  await waitFor(() => expect(r.reqs.find((x) => x.method === "PATCH")?.body).toEqual({ city: "Nashik", seen: { city: "Pune" } }));
});

it("quick job: a typed item that was not added is pointed out", async () => {
  await act(async () => { renderAs(<QuickJob />, ["bills.create", "jobs.create", "payments.record", "customers.view", "customers.edit", "money.view", "jobs.prices"], {}); });
  const box = screen.queryAllByRole("textbox").find((e) => /work|item|service/i.test(e.getAttribute("aria-label") ?? "" + (e as HTMLInputElement).labels?.[0]?.textContent + e.getAttribute("placeholder")));
  expect(box).toBeTruthy();
  fireEvent.change(box!, { target: { value: "Puncture" } });
  expect(await screen.findByText(/This item is not on the bill yet/)).toBeTruthy();
});
