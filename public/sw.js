/* KEPLIX phone notifications. Shows the message the server sent and opens the right page when tapped.
   It has no fetch handler on purpose: it never stores or changes pages, so it cannot serve old data. */
const HOME = "/app/notifications";
const safeUrl = (u) => (typeof u === "string" && /^\/app(\/|$)/.test(u) ? u : HOME);

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data ? e.data.json() : {}; } catch { /* unreadable: still show something, browsers require it */ }
  e.waitUntil(self.registration.showNotification(m.title || "KEPLIX", {
    body: m.body || "", tag: m.tag || undefined, icon: "/icons/icon-192.png", badge: "/icons/badge-96.png", data: { url: safeUrl(m.url) },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = safeUrl(e.notification.data && e.notification.data.url);
  e.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: "window" });
    // only a tab already on that page is reused: moving another tab could lose a half-filled form
    const same = tabs.find((t) => { const l = new URL(t.url); return l.pathname + l.search === url; });
    if (same) return same.focus();
    return self.clients.openWindow(url);
  })());
});
