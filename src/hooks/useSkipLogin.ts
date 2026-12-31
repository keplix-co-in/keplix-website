"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getToken } from "@/lib/session";

/** Someone who is already signed in goes straight to the app instead of seeing the sign-in form again. */
export function useSkipLogin(on = true) {
  const router = useRouter();
  useEffect(() => {
    if (!on) return;
    let live = true;
    getToken().then((t) => { if (live && t) router.replace("/app/today"); }).catch(() => { /* show the form */ });
    return () => { live = false; };
    // once, when the page opens: signing in on this page moves on by itself
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
