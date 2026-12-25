import { readFileSync } from "node:fs";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PushCard } from "@/components/PushCard";
import { renderAs } from "@/test/renderAs";

const KEY = "BAEC"; // bytes 4,1,2
type Sub = { endpoint: string; options: { applicationServerKey: ArrayBuffer }; unsubscribe: ReturnType<typeof vi.fn>; toJSON: () => unknown };
let sub: Sub | null; let ask: NotificationPermission; let subscribe: ReturnType<typeof vi.fn>;
const makeSub = (key: number[] = [4, 1, 2]): Sub => ({ endpoint: "https://push.example/1", options: { applicationServerKey: new Uint8Array(key).buffer },
  unsubscribe: vi.fn(async () => { sub = null; return true; }), toJSON: () => ({ keys: { p256dh: "p", auth: "a" } }) });

beforeEach(() => {
  vi.resetModules(); localStorage.clear(); sub = null; ask = "granted";
  subscribe = vi.fn(async () => (sub = makeSub()));
  const reg = { pushManager: { getSubscription: async () => sub, subscribe } };
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { register: vi.fn(async () => reg), ready: Promise.resolve(reg), getRegistration: async () => reg } });
  vi.stubGlobal("PushManager", class {});
  const N = { permission: "default" as NotificationPermission, requestPermission: async () => (N.permission = ask) };
  vi.stubGlobal("Notification", N);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); Reflect.deleteProperty(navigator, "serviceWorker"); });
const lib = () => import("@/lib/push");

describe("push on this device", () => {
  it("turns on, remembers whose it is, and turns off", async () => {
    const p = await lib(); const save = vi.fn(async () => ({}));
    expect(await p.pushState("g1:u1")).toBe("off");
    expect(await p.turnOnPush(KEY, "g1:u1", "hi", save)).toBe("on");
    expect(save).toHaveBeenCalledWith({ endpoint: "https://push.example/1", keys: { p256dh: "p", auth: "a" }, lang: "hi" });
    expect(await p.pushState("g1:u1")).toBe("on");
    expect(await p.pushState("g1:u2")).toBe("off");
    const f = vi.fn(async (_u: string, _i: RequestInit) => ({})); vi.stubGlobal("fetch", f); const was = sub!;
    await p.turnOffPush("tok");
    expect(was.unsubscribe).toHaveBeenCalled();
    expect(f.mock.calls[0][0]).toMatch(/\/v1\/push\/devices\/remove$/);
    expect(JSON.parse(f.mock.calls[0][1].body as string)).toEqual({ endpoint: "https://push.example/1" });
    expect(p.pushIsOn()).toBe(false);
  });
  it("leaves nothing on when the server refuses", async () => {
    const p = await lib();
    await expect(p.turnOnPush(KEY, "g1:u1", "en", async () => { throw new Error("no"); })).rejects.toThrow("no");
    expect(sub).toBeNull(); expect(p.pushIsOn()).toBe(false);
  });
  it("does nothing when the person says no", async () => {
    ask = "denied"; const p = await lib();
    expect(await p.turnOnPush(KEY, "g1:u1", "en", vi.fn())).toBe("blocked");
    expect(subscribe).not.toHaveBeenCalled(); expect(await p.pushState("g1:u1")).toBe("blocked");
  });
  it("replaces a subscription made with an older key", async () => {
    const old = (sub = makeSub([9, 9])); const p = await lib();
    await p.turnOnPush(KEY, "g1:u1", "en", async () => ({}));
    expect(old.unsubscribe).toHaveBeenCalled(); expect(subscribe).toHaveBeenCalledTimes(1);
  });
  it("saves again once per visit for the same person", async () => {
    localStorage.setItem("keplix.push", "g1:u1"); sub = makeSub(); const p = await lib(); const save = vi.fn(async () => ({}));
    await p.keepPush("g1:u1", "en", save); await p.keepPush("g1:u1", "en", save);
    expect(save).toHaveBeenCalledTimes(1);
    await p.keepPush("g1:u1", "hi", save); expect(save).toHaveBeenCalledTimes(2);
  });
  it("stops, never moves, notifications when someone else signs in on a shared phone", async () => {
    localStorage.setItem("keplix.push", "g1:u1"); const s = (sub = makeSub()); const p = await lib(); const save = vi.fn();
    await p.keepPush("g1:u2", "en", save);
    expect(save).not.toHaveBeenCalled(); expect(s.unsubscribe).toHaveBeenCalled(); expect(p.pushIsOn()).toBe(false);
  });
  it("sign-out turns it off and still works when the server is unreachable", async () => {
    localStorage.setItem("keplix.push", "g1:u1"); localStorage.setItem("garage-os-staff-token", "tok"); const s = (sub = makeSub());
    const f = vi.fn(async (_u: string, _i: RequestInit) => { throw new Error("offline"); }); vi.stubGlobal("fetch", f);
    const { signOut } = await import("@/lib/session"); await signOut();
    expect((f.mock.calls[0][1].headers as Record<string, string>).Authorization).toBe("Bearer tok");
    expect(s.unsubscribe).toHaveBeenCalled(); expect(localStorage.getItem("garage-os-staff-token")).toBeNull();
  });
});

describe("PushCard", () => {
  const data = (o = {}): [RegExp, unknown][] => [[/^PATCH \/push$/, { ok: true, off: ["booking"] }], [/^POST \/push/, { ok: true }], [/^\/push$/, { publicKey: KEY, kinds: ["job_given", "booking"], off: [], devices: 0, ...o }]];
  it("asks only after a tap, then shows this role's kinds", async () => {
    const v = renderAs(<PushCard />, ["jobs.view_own"], { data: data() });
    const b = await screen.findByRole("button", { name: "Turn on notifications" });
    expect(Notification.permission).toBe("default"); expect(screen.queryByRole("switch")).toBeNull();
    fireEvent.click(b);
    await screen.findByText(/^On\. /);
    expect(v.reqs.some((r) => r.method === "POST" && r.path === "/push/devices")).toBe(true);
    expect(screen.getAllByRole("switch")).toHaveLength(2);
    fireEvent.click(screen.getByRole("switch", { name: "New online booking" }));
    await waitFor(() => expect(screen.getByRole("switch", { name: "New online booking" }).getAttribute("aria-checked")).toBe("false"));
    expect(v.reqs.find((r) => r.method === "PATCH")?.body).toEqual({ off: ["booking"] });
  });
  it("offers no button while the server is not set up", async () => {
    renderAs(<PushCard />, [], { data: data({ publicKey: null, kinds: [] }) });
    await screen.findByText(/not ready yet/); expect(screen.queryByRole("button")).toBeNull();
  });
  it("says so in a browser that cannot do it", async () => {
    vi.stubGlobal("PushManager", undefined); Reflect.deleteProperty(window, "PushManager");
    renderAs(<PushCard />, [], { data: data() });
    await screen.findByText(/Open KEPLIX in Chrome/);
  });
});

describe("sw.js", () => {
  const boot = (tabs: unknown[] = []) => {
    const on: Record<string, (e: unknown) => void> = {}; const show = vi.fn(async () => {}); const openWindow = vi.fn(async () => {});
    const self = { addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, registration: { showNotification: show }, clients: { matchAll: async () => tabs, openWindow, claim: vi.fn() }, skipWaiting: vi.fn() };
    new Function("self", readFileSync("public/sw.js", "utf8"))(self);
    const fire = async (n: string, e: object) => { let p: unknown; on[n]({ ...e, waitUntil: (x: unknown) => { p = x; } }); await p; };
    return { on, show, openWindow, fire };
  };
  const tap = (url: string) => ({ notification: { close: vi.fn(), data: { url } } });
  it("shows the message, survives an unreadable one, and never touches page loads", async () => {
    const s = boot(); await s.fire("push", { data: { json: () => ({ title: "T", body: "B", url: "/app/jobs/1", tag: "j1" }) } });
    expect(s.show).toHaveBeenCalledWith("T", expect.objectContaining({ body: "B", tag: "j1", data: { url: "/app/jobs/1" } }));
    await s.fire("push", { data: { json: () => { throw new Error("x"); } } });
    expect(s.show).toHaveBeenLastCalledWith("KEPLIX", expect.anything()); expect(s.on.fetch).toBeUndefined();
  });
  it("opens only KEPLIX app pages", async () => {
    const s = boot();
    for (const bad of ["https://evil.example/app/x", "//evil.example", "/application", "javascript:1"]) await s.fire("notificationclick", tap(bad));
    expect(s.openWindow.mock.calls.every((c) => (c as unknown[])[0] === "/app/notifications")).toBe(true);
    await s.fire("notificationclick", tap("/app/bills/9?pay=1")); expect(s.openWindow).toHaveBeenLastCalledWith("/app/bills/9?pay=1");
  });
  it("reuses a tab already on that page", async () => {
    const focus = vi.fn(async () => {}); const s = boot([{ url: "https://keplix.co.in/app/jobs/1", focus }]);
    await s.fire("notificationclick", tap("/app/jobs/1")); expect(focus).toHaveBeenCalled(); expect(s.openWindow).not.toHaveBeenCalled();
  });
});
