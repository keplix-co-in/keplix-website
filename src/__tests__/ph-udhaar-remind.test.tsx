import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { PhUdhaar } from "@/components/phone/PhUdhaar";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

const row = { customer: { id: "c1", name: "Asha", phone: "9810012345" }, balancePaise: 118000, ageDays: 40 };
const page = { totalPaise: 118000, pendingPaise: 0, buckets: [], oldest: row, customers: [row] };
const open = async (perms = ["udhaar.view", "udhaar.manage"]) => {
  let r!: ReturnType<typeof renderAs>;
  await act(async () => { r = renderAs(<PhUdhaar />, perms, { data: [[/POST .*remind-over/, { customers: [row] }], [/POST .*\/remind$/, { ok: true }], [/\/udhaar/, page]] }); });
  await screen.findByText("Asha");
  return r;
};

it("Remind on WhatsApp opens WhatsApp to that customer and notes it once", async () => {
  const r = await open();
  const a = screen.getByRole("link", { name: "Remind on WhatsApp" });
  const href = decodeURIComponent(a.getAttribute("href")!);
  expect(href).toContain("https://wa.me/919810012345?text=");
  expect(href).toContain("₹1,180");
  fireEvent.click(a);
  await waitFor(() => expect(r.reqs.filter((x) => x.method === "POST").map((x) => x.path)).toEqual(["/udhaar/customers/c1/remind"]));
});

it("Remind all shows one WhatsApp link per late customer", async () => {
  await open();
  fireEvent.click(screen.getByRole("button", { name: /Remind all who are late/ }));
  const a = await screen.findByRole("link", { name: /Asha · ₹1,180/ });
  expect(a.getAttribute("href")).toContain("https://wa.me/919810012345?text=");
  expect(screen.queryByRole("button", { name: /Remind all/ })).toBeNull();
});

it("no reminder buttons without the permission", async () => {
  await open(["udhaar.view"]);
  expect(screen.queryByText("Remind on WhatsApp")).toBeNull();
  expect(screen.queryByText(/Remind all/)).toBeNull();
});
