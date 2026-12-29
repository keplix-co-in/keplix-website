import { NextResponse, type NextRequest } from "next/server";
import { alwaysOpen, gateOn, OPENS_AT, PREVIEW_COOKIE } from "@/lib/launch";

const DEV = process.env.NODE_ENV === "development";

/** Holds every page behind the timer until the opening time. The clock used is the server's, never the visitor's. */
export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;
  const now = Date.now();
  if (!gateOn(now, DEV ? "off" : process.env.LAUNCH_GATE)) {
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

  // Home answers as a normal page. Every other address says "not yet" (503), so Google keeps what it already knows about it.
  const res = NextResponse.rewrite(new URL("/opening", req.url), pathname === "/" ? undefined : { status: 503 });
  res.headers.set("Cache-Control", "no-store");
  if (pathname !== "/") res.headers.set("Retry-After", String(Math.ceil((OPENS_AT - now) / 1000)));
  return res;
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
