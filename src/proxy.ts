import { NextResponse, type NextRequest } from "next/server";
import { alwaysOpen, gateOn, OPENS_AT, PREVIEW_COOKIE } from "@/lib/launch";

/** Holds every page except the home page behind the timer until the opening time. The clock used is the server's, never the visitor's. */
export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const now = Date.now();
  if (!gateOn(now)) {
    if (pathname !== "/opening") return NextResponse.next();
    return NextResponse.redirect(new URL("/", req.url));
  }
  if (alwaysOpen(pathname)) return NextResponse.next();

  const key = process.env.LAUNCH_PREVIEW_KEY;
  if (key && key.length >= 16) {
    if (searchParams.get("preview") === key) {
      const res = NextResponse.redirect(new URL(pathname, req.url));
      res.cookies.set(PREVIEW_COOKIE, key, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: new Date(OPENS_AT) });
      res.headers.set("Cache-Control", "no-store");
      return res;
    }
    if (req.cookies.get(PREVIEW_COOKIE)?.value === key) return NextResponse.next();
  }

  // The home page is open to everyone; it shows the time left itself.
  if (pathname === "/") return NextResponse.next();

  // Every other address says "not yet" (503), so Google keeps what it already knows about it.
  const res = NextResponse.rewrite(new URL("/opening", req.url), { status: 503 });
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("Retry-After", String(Math.ceil((OPENS_AT - now) / 1000)));
  return res;
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
