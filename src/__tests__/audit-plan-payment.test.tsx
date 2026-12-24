import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
import { renderAs } from "@/test/renderAs";
import Audit from "@/app/app/audit/page";

const row = { entity: "PlanPayment", entityId: "cmabc123456", target: "PlanPayment 123456", actor: null, createdAt: "2026-12-22T06:00:00.000Z" };
const show = (logs: object[]) => renderAs(<Audit />, ["audit.view"], { roleKey: "owner", data: [[/audit/, { total: logs.length, people: [], logs }]] });
afterEach(() => localStorage.clear());

it("a plan payment shows only what was sent, and names it in plain words", async () => {
  show([{ ...row, id: "1", action: "settings.plan_payment", before: null, after: { plan: "starter", amountPaise: 117882, utr: "123456789012" } }]);
  expect(await screen.findByText("Plan payment")).toBeInTheDocument();
  expect(screen.queryByText(/PlanPayment/)).toBeNull();
  expect(screen.getByText(/Plan: Workshop Starter, Amount: .*1,178\.82, UTR: 123456789012/)).toBeInTheDocument();
  expect(screen.queryByText(/none/)).toBeNull();
  expect(screen.queryByText("→")).toBeNull();
});

it("a real change still shows both sides, and an emptied field still says none", async () => {
  show([
    { ...row, id: "1", entity: "Garage", target: "Garage profile", action: "garage.edit", before: { upiId: "a@upi" }, after: { upiId: null } },
    { ...row, id: "2", entity: "Role", target: "Role", action: "role.delete", before: { name: "Helper" }, after: null },
  ]);
  expect(await screen.findByText("a@upi")).toBeInTheDocument();
  expect(screen.getByText("none")).toBeInTheDocument();
  expect(screen.getByText("Helper")).toBeInTheDocument();
  expect(screen.getAllByText("→")).toHaveLength(1);
});

it("reads in Hindi", async () => {
  localStorage.setItem("keplix.lang", "hi");
  show([{ ...row, id: "1", action: "settings.plan_payment", before: null, after: { plan: "starter", utr: "123456789012" } }]);
  expect(await screen.findByText("प्लान पेमेंट")).toBeInTheDocument();
  expect(screen.queryByText(/कुछ नहीं/)).toBeNull();
});
