import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { HelpCentre } from "@/app/help/HelpCentre";
import { ARTICLES } from "@/components/help/articles";

afterEach(cleanup);
const rows = () => document.querySelectorAll("details").length;
const owner = ARTICLES.filter((a) => !a.forMechanic);

it("shows every owner answer and no made-up videos", () => {
  render(<HelpCentre />);
  expect(rows()).toBe(owner.length);
  expect(document.body.textContent).not.toMatch(/video/i);
  expect(screen.getByRole("link", { name: "support@keplix.co.in" })).toHaveAttribute("href", "mailto:support@keplix.co.in");
});

it("filters by word and by topic, and says so when nothing matches", () => {
  render(<HelpCentre />);
  fireEvent.change(screen.getByLabelText("Topic"), { target: { value: "Bills & GST" } });
  expect(rows()).toBe(owner.filter((a) => a.topic === "Bills & GST").length);
  fireEvent.change(screen.getByLabelText("Search help"), { target: { value: "zzzz" } });
  expect(rows()).toBe(0);
  expect(screen.getByText(/No answer matches/)).toBeInTheDocument();
});
