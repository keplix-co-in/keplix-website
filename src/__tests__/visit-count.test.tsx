import { render } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import sitemap from "@/app/sitemap";
import { VisitCount, isCounted, onlyPublic } from "@/components/site/VisitCount";

const at = vi.hoisted(() => ({ path: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => at.path }));
vi.mock("@vercel/analytics/next", () => ({ Analytics: () => <i data-testid="count" /> }));
beforeEach(() => { at.path = "/"; });

const PRIVATE = ["/app", "/app/jobs/1", "/pay/abc", "/e/abc", "/s/abc", "/r/abc", "/u/abc", "/join/abc", "/book/x", "/login", "/signup", "/setup", "/reset-password", "/blog/a/b", "/helpx", ""];

test("every page in the sitemap is counted", () => {
  for (const { url } of sitemap()) expect(isCounted(new URL(url).pathname), url).toBe(true);
});

test("the app, customer links and sign-in pages do not load the counter", () => {
  for (const p of PRIVATE) { at.path = p; const r = render(<VisitCount />); expect(r.queryByTestId("count"), p).toBeNull(); r.unmount(); }
  at.path = "/help"; expect(render(<VisitCount />).queryByTestId("count")).not.toBeNull();
});

test("a private page is never sent, even when the counter is already loaded", () => {
  for (const p of PRIVATE.filter(Boolean)) expect(onlyPublic({ type: "pageview", url: `https://keplix.co.in${p}` }), p).toBeNull();
});

test("keys after ? and # are cut off", () => {
  expect(onlyPublic({ type: "pageview", url: "https://keplix.co.in/?preview=KEY#access_token=x" })).toEqual({ type: "pageview", url: "https://keplix.co.in/" });
});
