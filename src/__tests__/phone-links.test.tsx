import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { steps } from "@/lib/steps";
import { fuelText } from "@/lib/fuel";
import JobsPage from "@/app/app/jobs/page";
import NewJobPage from "@/app/app/jobs/new/page";
import PartsPage from "@/app/app/parts/page";
import UdhaarPage from "@/app/app/udhaar/page";

/** On a phone, a link that carries a filter, a car or a customer must open with it, not on the plain screen. */
let search = "";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/app/jobs", useSearchParams: () => new URLSearchParams(search) }));
vi.mock("@/hooks/useMe", () => ({ useCan: () => () => true, useMe: () => ({ data: { user: { name: "Owner" }, role: { key: "owner", name: "Owner" }, garage: {} } }) }));
vi.mock("@/hooks/useLocked", () => ({ useLocked: () => false }));

const job = (id: string, plate: string, status: string, billed = false) => ({ id, number: 1, status, billed, complaint: "Service", createdAt: new Date().toISOString(), vehicle: { id: `v${id}`, plate, make: "Maruti", model: "Swift" } });
const part = (id: string, name: string, onHand: number) => ({ id, name, onHand, reorderLevel: 2, low: onHand <= 2, unit: "pcs", sellPaise: 100, buyPaise: 50 });
const open = (ui: ReactElement, q: string) => { search = q; return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>); };
/** The phone half of a page; null when the page shows the full screen on phones too. */
const phone = (c: HTMLElement) => c.querySelector<HTMLElement>(".md\\:hidden");

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never); // the signature box; jsdom cannot draw
  vi.spyOn(api, "jobs").mockResolvedValue([job("a", "HR26AA1111", "ready"), job("b", "HR26BB2222", "estimate_sent"), job("c", "HR26CC3333", "ready", true)] as never);
  vi.spyOn(api, "parts").mockImplementation((async (p: { low?: string }) => [part("p1", "Oil filter", 1), part("p2", "Brake pad", 9)].filter((x) => !p?.low || x.low)) as never);
  vi.spyOn(api, "serviceNames").mockResolvedValue({ fromCatalogue: false, services: [] } as never);
  vi.spyOn(api, "staff").mockResolvedValue([] as never);
  vi.spyOn(api, "vehicles").mockResolvedValue([] as never);
  vi.spyOn(steps, "lookup").mockResolvedValue({ customer: null, vehicles: [] } as never);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const cars = (c: HTMLElement) => [...phone(c)!.querySelectorAll('a[href^="/app/jobs/"]')].map((a) => a.getAttribute("href"));

describe("phone Jobs list opened from a link", () => {
  it("shows every open car without a filter", async () => {
    const { container: c } = open(<JobsPage />, "");
    await vi.waitFor(() => expect(cars(c)).toHaveLength(3));
  });
  it("opens on the status the link asks for", async () => {
    const { container: c } = open(<JobsPage />, "status=ready");
    await vi.waitFor(() => expect(cars(c)).toEqual(["/app/jobs/a", "/app/jobs/c"]));
    expect(screen.getByText(/Showing only: Ready/)).toBeTruthy(); // the desktop line, in words
  });
  it("opens on the stage the Dashboard counted, and lets go of it", async () => {
    const { container: c } = open(<JobsPage />, "stage=handover");
    await vi.waitFor(() => expect(cars(c)).toEqual(["/app/jobs/c"]));
    fireEvent.click(within(phone(c)!).getByRole("button", { name: "Show all" }));
    expect(cars(c)).toHaveLength(3);
  });
  it("a tapped filter replaces the stage", async () => {
    const { container: c } = open(<JobsPage />, "stage=handover");
    await vi.waitFor(() => expect(cars(c)).toHaveLength(1));
    fireEvent.click(within(phone(c)!).getByRole("button", { name: "Waiting" }));
    expect(cars(c)).toEqual(["/app/jobs/b"]);
  });
});

describe("phone New job opened from a link", () => {
  it("fills in the plate of the car it came from", () => {
    const { container: c } = open(<NewJobPage />, "q=HR26AA1111");
    expect(phone(c)!.querySelector<HTMLInputElement>("#ph-plate")!.value).toBe("HR26AA1111");
  });
  it("keeps a customer who has no car yet, and asks for the plate", async () => {
    vi.spyOn(api, "customer").mockResolvedValue({ id: "c1", name: "Meera Kapoor", phone: "9000000001", vehicles: [] } as never);
    const { container: c } = open(<NewJobPage />, "customerId=c1");
    expect(phone(c)).toBeNull();
    expect((await screen.findAllByText(/Meera Kapoor/)).length).toBeGreaterThan(0);
    expect(c.querySelector("#pplate")).toBeTruthy();
  });
});

describe("phone Stock and Dues opened from a link", () => {
  it("opens the low stock notification on the low parts", async () => {
    const { container: c } = open(<PartsPage />, "low=1");
    expect(await within(phone(c)!).findByText("Oil filter")).toBeTruthy();
    expect(screen.queryByText("Brake pad")).toBeNull();
  });
  it("'on desk' links open the full page on the phone", () => {
    vi.spyOn(api, "udhaarPage").mockReturnValue(new Promise(() => undefined) as never);
    expect(phone(open(<PartsPage />, "desk=1").container)).toBeNull();
    cleanup();
    expect(phone(open(<UdhaarPage />, "desk=1").container)).toBeNull();
    cleanup();
    expect(phone(open(<UdhaarPage />, "").container)).toBeTruthy();
  });
});

it("writes the fuel as people do", () => {
  expect(["ev", "cng", "petrol", null].map(fuelText)).toEqual(["EV", "CNG", "Petrol", ""]);
});
