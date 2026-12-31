import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HELP, NEEDS } from "@/app/help/answers";
import { HelpCentre } from "@/app/help/HelpCentre";

afterEach(() => { cleanup(); vi.unstubAllEnvs(); });
const rows = () => document.querySelectorAll("details").length;
const all = HELP.reduce((n, t) => n + t.answers.length, 0);
const mail = () => screen.getByRole("link", { name: /^Email/ }).getAttribute("href")!;

it("shows every answer, and every topic link lands on a section", () => {
  render(<HelpCentre />);
  expect(rows()).toBe(all);
  const links = screen.getByRole("navigation", { name: "Help topics" }).querySelectorAll("a");
  expect(links).toHaveLength(HELP.length + 1);
  links.forEach((a) => expect(document.querySelector(a.getAttribute("href")!)).not.toBeNull());
});

it("searches every word, puts answers first, and says so when nothing matches", () => {
  render(<HelpCentre />);
  const box = screen.getByLabelText("Search help");
  fireEvent.change(box, { target: { value: "forgot PIN" } });
  expect(screen.getByText("A staff member forgot their PIN")).toBeInTheDocument();
  expect(rows()).toBeLessThan(all);
  expect(screen.getByLabelText("Answers").compareDocumentPosition(document.getElementById("talk")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.change(box, { target: { value: "zzzz" } });
  expect(rows()).toBe(0);
  expect(screen.getByRole("status")).toHaveTextContent("0 answers found");
});

it("uses the company number for WhatsApp and calls", () => {
  vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", undefined);
  vi.stubEnv("NEXT_PUBLIC_SUPPORT_PHONE", undefined);
  render(<HelpCentre />);
  expect(screen.getByRole("link", { name: "Chat on WhatsApp" }).getAttribute("href")).toContain("wa.me/919354080492");
  expect(screen.getByRole("link", { name: "Call +91 93540 80492" })).toHaveAttribute("href", "tel:+919354080492");
});

it("shows no WhatsApp or phone when the number is switched off", () => {
  vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "");
  vi.stubEnv("NEXT_PUBLIC_SUPPORT_PHONE", "");
  render(<HelpCentre />);
  expect(screen.queryByRole("link", { name: /WhatsApp|^Call/ })).toBeNull();
  expect(mail()).toContain("mailto:support@keplix.co.in?subject=");
});

it("changes the ready message with the need, on WhatsApp, phone and email", () => {
  vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "+91 90000 00000");
  vi.stubEnv("NEXT_PUBLIC_SUPPORT_PHONE", "+91 90000 00000");
  render(<HelpCentre />);
  fireEvent.click(screen.getByLabelText("Plan, payment or refund"));
  const plan = NEEDS.find((n) => n.id === "plan")!;
  expect(new URL(screen.getByRole("link", { name: "Chat on WhatsApp" }).getAttribute("href")!).searchParams.get("text")).toBe(plan.message);
  expect(screen.getByRole("link", { name: "Call +91 90000 00000" })).toHaveAttribute("href", "tel:+919000000000");
  expect(decodeURIComponent(mail())).toContain(plan.message);
});

it("keeps privacy on its own email and sends a garage's customer back to the garage", () => {
  vi.stubEnv("NEXT_PUBLIC_WHATSAPP_NUMBER", "919000000000");
  render(<HelpCentre />);
  fireEvent.click(screen.getByLabelText("My data and privacy"));
  expect(mail()).toContain("mailto:privacy@keplix.co.in");
  expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
  fireEvent.click(screen.getByLabelText("My car is at a garage"));
  expect(screen.queryByRole("link", { name: /^Email|WhatsApp/ })).toBeNull();
});
