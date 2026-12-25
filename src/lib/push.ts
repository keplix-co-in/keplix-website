/** Phone notifications on THIS device. The server decides who gets what; this file only turns the browser side on and off.
 *  It must not import lib/api (lib/session uses it at sign-out, and api imports session). */
const KEY = "keplix.push"; // whose notifications this browser shows: "<garage id>:<user id>"
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export const pushWho = (me: { user: { id: string }; garage: { id: string } }) => `${me.garage.id}:${me.user.id}`;
export const pushIsOn = () => !!owner();

export type PushState = "on" | "off" | "blocked" | "iphone" | "unsupported";
export interface DeviceBody { endpoint: string; keys: { p256dh: string; auth: string }; lang: "en" | "hi" }

const owner = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const setOwner = (who: string | null) => { try { if (who) localStorage.setItem(KEY, who); else localStorage.removeItem(KEY); } catch { /* private mode */ } };
const supported = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

async function currentSub(): Promise<PushSubscription | null> {
  if (!supported()) return null;
  const reg = await navigator.serviceWorker.getRegistration("/");
  return (await reg?.pushManager.getSubscription()) ?? null;
}
const bodyOf = (s: PushSubscription, lang: "en" | "hi"): DeviceBody => {
  const j = s.toJSON();
  return { endpoint: s.endpoint, keys: { p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" }, lang };
};
const bytes = (b64url: string) => {
  const raw = atob(b64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64url.length / 4) * 4, "="));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const sameKey = (a: ArrayBuffer | null | undefined, b: Uint8Array) => { if (!a) return true; const x = new Uint8Array(a); return x.length === b.length && x.every((v, i) => v === b[i]); };

export async function pushState(who: string): Promise<PushState> {
  if (!supported()) return typeof window !== "undefined" && isApple() ? "iphone" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  return owner() === who && (await currentSub()) ? "on" : "off";
}

/** Call only from a tap: browsers block the question otherwise. `save` sends the device to the server; if that fails nothing stays on. */
export async function turnOnPush(publicKey: string, who: string, lang: "en" | "hi", save: (b: DeviceBody) => Promise<unknown>): Promise<PushState> {
  if ((await Notification.requestPermission()) !== "granted") return Notification.permission === "denied" ? "blocked" : "off";
  await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  const reg = await navigator.serviceWorker.ready;
  const key = bytes(publicKey);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options?.applicationServerKey, key)) { await sub.unsubscribe(); sub = null; }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  try { await save(bodyOf(sub, lang)); } catch (e) { await sub.unsubscribe().catch(() => {}); setOwner(null); throw e; }
  setOwner(who);
  return "on";
}

let kept = "";
/** Once per visit: tell the server this device is still in use, and in which language. On a shared device where another person
 *  has signed in, stop the earlier person's notifications instead of moving them to someone who never asked. */
export async function keepPush(who: string, lang: "en" | "hi", save: (b: DeviceBody) => Promise<unknown>) {
  const mine = owner();
  if (!mine || kept === `${who}:${lang}`) return;
  kept = `${who}:${lang}`;
  try {
    const sub = await currentSub();
    if (mine !== who || !sub) { setOwner(null); await sub?.unsubscribe(); return; }
    await save(bodyOf(sub, lang));
  } catch { kept = ""; /* offline or server busy: try again on the next visit */ }
}

/** Turn this device off. The browser side always goes; the server is told when it can be reached (a dead address is also dropped there on the next send). */
export async function turnOffPush(token: string | null) {
  if (!owner()) return;
  setOwner(null); kept = "";
  await Promise.race([stop(token), new Promise((r) => setTimeout(r, 4000))]);
}
async function stop(token: string | null) {
  try {
    const sub = await currentSub();
    if (!sub) return;
    const { endpoint } = sub;
    await sub.unsubscribe();
    if (token) await fetch(`${API_URL}/v1/push/devices/remove`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ endpoint }), signal: AbortSignal.timeout(3000), keepalive: true,
    });
  } catch { /* never hold up a sign-out */ }
}
