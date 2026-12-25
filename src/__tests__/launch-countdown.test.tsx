import { act, cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LaunchCountdown, OPENS_AT } from "@/components/site/LaunchCountdown";

const at = (iso: string) => vi.setSystemTime(new Date(iso));

describe("launch countdown", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  it("opens at midnight in India", () => {
    expect(new Date(OPENS_AT).toISOString()).toBe("2026-12-31T18:30:00.000Z");
  });

  it("shows the days, hours, minutes and seconds left, and counts down", () => {
    at("2026-12-25T19:58:55+05:30");
    render(<LaunchCountdown />);
    expect(screen.getByRole("timer").textContent).toBe("06days04hours01minutes05seconds");
    act(() => { vi.advanceTimersByTime(6000); });
    expect(screen.getByRole("timer").textContent).toBe("06days04hours00minutes59seconds");
  });

  it("goes away by itself at the opening time", () => {
    at("2026-12-31T23:59:58+05:30");
    const { container } = render(<LaunchCountdown />);
    expect(screen.getByRole("timer").textContent).toContain("02seconds");
    act(() => { vi.advanceTimersByTime(2000); });
    expect(container.innerHTML).toBe("");
  });

  it("shows nothing after the opening time", () => {
    at("2027-02-01T10:00:00+05:30");
    expect(render(<LaunchCountdown />).container.innerHTML).toBe("");
  });

  it("sends the date without numbers from the server", () => {
    at("2026-12-25T20:00:00+05:30");
    const html = renderToString(<LaunchCountdown />);
    expect(html).toContain("KEPLIX opens on 1 January 2027");
    expect(html).toContain("--");
  });
});
