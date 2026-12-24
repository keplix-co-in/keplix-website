import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import Ledger from "@/app/app/udhaar/[id]/page";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

const ledger = { customer: { id: "c1", name: "Asha", phone: "9810012345" }, vehicle: null, balancePaise: 118000, openBillIds: ["b1"], ageDays: 3, limitPaise: 500000, limitUsedPct: 24, limitIsCustom: false, entries: [], reminders: [], promise: null };
const open = async (over: object = {}, perms = ["udhaar.view", "udhaar.manage"]) => {
  const params = Promise.resolve({ id: "c1" });
  let r!: ReturnType<typeof renderAs>;
  await act(async () => { r = renderAs(<Ledger params={params} />, perms, { data: [[/POST .*\/remind/, { ok: true }], [/\/udhaar\/customers\/c1$/, { ...ledger, ...over }]] }); });
  await screen.findAllByText(/Asha/);
  return r;
};

it("Send reminder now opens WhatsApp to the customer with the amount, and records it once", async () => {
  const r = await open();
  const a = screen.getByRole("link", { name: "Send reminder now" });
  const href = decodeURIComponent(a.getAttribute("href")!);
  expect(href).toContain("https://wa.me/919810012345?text=");
  expect(href).toContain("₹1,180");
  expect(a.getAttribute("target")).toBe("_blank");
  fireEvent.click(a);
  await waitFor(() => expect(r.reqs.filter((x) => x.method === "POST")).toEqual([{ method: "POST", path: "/udhaar/customers/c1/remind", body: { channel: "whatsapp" } }]));
});

it("there is no reminder when nothing is owed, or without the permission", async () => {
  const r = await open({ balancePaise: 0 });
  expect(screen.queryByText("Send reminder now")).toBeNull();
  r.unmount();
  await open({}, ["udhaar.view"]);
  expect(screen.queryByText("Send reminder now")).toBeNull();
});
