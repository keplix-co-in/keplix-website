import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useLeaveWarning } from "@/hooks/useLeaveWarning";
import { useSkipLogin } from "@/hooks/useSkipLogin";
import { stillOpen } from "@/lib/groupE";
import { LinkState } from "@/components/customer/LinkFrame";
import { ApiError } from "@/lib/api";

const m = vi.hoisted(() => ({ replace: vi.fn(), token: null as string | null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: m.replace, push: vi.fn() }) }));
vi.mock("@/lib/session", async (o) => ({ ...(await o<object>()), getToken: async () => m.token }));
afterEach(() => { vi.restoreAllMocks(); m.replace.mockReset(); });

function Form({ dirty }: { dirty: boolean }) { useLeaveWarning(dirty); return <a href="/app/other">Other</a>; }
/** True when the click was stopped by the question. */
const stopped = () => !fireEvent.click(screen.getByText("Other"));

it("asks before a typed form is left by a link, and stays on No", () => {
  const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
  const v = render(<Form dirty={false} />);
  screen.getByText("Other").addEventListener("click", (e) => { if (!e.defaultPrevented) e.preventDefault(); }, { once: true });
  stopped(); expect(ask).not.toHaveBeenCalled();
  v.rerender(<Form dirty />);
  expect(stopped()).toBe(true); expect(ask).toHaveBeenCalledTimes(1);
});
it("asks on Back, and stops asking once the form is gone", () => {
  const ask = vi.spyOn(window, "confirm").mockReturnValue(false);
  const push = vi.spyOn(history, "pushState");
  const v = render(<Form dirty />);
  expect(push).toHaveBeenCalledTimes(1);
  act(() => { window.dispatchEvent(new PopStateEvent("popstate")); });
  expect(ask).toHaveBeenCalledTimes(1); expect(push).toHaveBeenCalledTimes(2);
  v.unmount(); window.dispatchEvent(new PopStateEvent("popstate")); expect(ask).toHaveBeenCalledTimes(1);
});

function Login() { useSkipLogin(); return <p>form</p>; }
it("someone signed in skips the login form; others stay", async () => {
  m.token = null; const v = render(<Login />); await act(async () => {}); expect(m.replace).not.toHaveBeenCalled(); v.unmount();
  m.token = "t"; render(<Login />); await waitFor(() => expect(m.replace).toHaveBeenCalledWith("/app/today"));
});

it("times already gone are closed, with the grace minutes given", () => {
  const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
  expect([stillOpen(ago(-5)), stillOpen(ago(5)), stillOpen(ago(5), 30), stillOpen(ago(31), 30)]).toEqual([true, false, true, false]);
});

it("a customer link shows the server's own reason when there is one", () => {
  const v = render(<LinkState error={new ApiError("SAME_NAME", "Two garages have this name.", 409)} />);
  expect(screen.getByText("Two garages have this name.")).toBeTruthy(); v.unmount();
  render(<LinkState error={new ApiError("INTERNAL", "boom", 500)} />); expect(screen.queryByText("boom")).toBeNull();
});
