/** Razorpay's own payment page. The address comes from our server; it is still checked here, so the owner is never sent anywhere else to pay. */
export function isPayPage(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && ["rzp.io", "razorpay.com"].some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch { return false; }
}
export const openPayPage = (url: string) => window.location.assign(url);

/** The order the payer came back from (?paid=…). It is taken out of the address so a reload or a shared link does not ask again. */
export function takeReturnedOrder(): string | null {
  const u = new URL(window.location.href);
  const id = u.searchParams.get("paid");
  if (id === null) return null;
  // Razorpay adds its own fields next to ours; they are never trusted, our server asks Razorpay instead
  window.history.replaceState(window.history.state, "", u.pathname);
  return /^[a-z0-9-]{8,40}$/i.test(id) ? id : null;
}
