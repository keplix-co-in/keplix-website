import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "@/lib/api";
import { steps } from "@/lib/steps";
import { PhJobWork } from "@/components/phone/PhJobWork";

const show = (error: Error) => {
  vi.spyOn(api, "job").mockRejectedValue(error);
  vi.spyOn(steps, "photos").mockRejectedValue(error);
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><PhJobWork id="j1" /></QueryClientProvider>);
};
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe("phone job screen when the job does not load", () => {
  it.each([403, 404])("tells a mechanic the job may be someone else's on %i", async (status) => {
    show(new ApiError("NOT_FOUND", "Job not found", status));
    expect(await screen.findByText("You cannot open this job")).toBeTruthy();
    expect(screen.queryByText(/is for mechanics|not for your role/)).toBeNull();
  });
  it("offers a retry when the server is busy, and does not blame the role", async () => {
    show(new ApiError("INTERNAL", "Server error", 500));
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.queryByText("You cannot open this job")).toBeNull();
  });
});
