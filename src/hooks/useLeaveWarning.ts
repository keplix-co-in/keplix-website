"use client";
import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n";

/** Asks before a half-filled form is lost: a link inside the app, the Back button, a reload or a closed tab.
 *  A save that goes on to another page with router.push is not asked about. */
export function useLeaveWarning(dirty: boolean) {
  const tr = useT();
  const text = tr("What you typed is not saved yet. Leave this page?");
  const msg = useRef(text);
  useEffect(() => { msg.current = text; }, [text]);
  useEffect(() => {
    if (!dirty) return;
    const here = location.href;
    const unload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.origin !== location.origin || a.hasAttribute("download") || a.href.split("#")[0] === location.href.split("#")[0]) return;
      if (!window.confirm(msg.current)) { e.preventDefault(); e.stopPropagation(); }
    };
    // Back lands on this same page once (the extra step added here), so there is a moment to ask.
    const back = () => {
      if (location.href !== here) return;
      if (window.confirm(msg.current)) { window.removeEventListener("popstate", back); history.back(); } else history.pushState(history.state, "", here);
    };
    history.pushState(history.state, "", here);
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", click, true);
    window.addEventListener("popstate", back);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", click, true);
      window.removeEventListener("popstate", back);
    };
  }, [dirty]);
}
