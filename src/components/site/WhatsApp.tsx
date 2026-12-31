"use client";
import { useEffect, useRef, useState } from "react";
import { whatsappHref } from "@/components/marketing/shared";
import { WHATSAPP_HELLO } from "@/lib/site";

const Icon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.5 20.5l1.3-4.3A8.5 8.5 0 1 1 8 19.3z" /><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.7-2.2-1.1-.9.9c-1.2-.5-2-1.3-2.5-2.5l.9-.9L10.7 7.5z" />
  </svg>
);

/** Opens a WhatsApp chat with the first message already written. Shows nothing if the number is switched off. */
export function WhatsAppButton() {
  const chat = whatsappHref(WHATSAPP_HELLO);
  return chat && <a className="btn b-wa" href={chat} target="_blank" rel="noreferrer"><Icon />Chat on WhatsApp for a 5-Min Demo</a>;
}

/** The hero button, once it has scrolled away, moves down to the corner. It leaves again when another WhatsApp button is on the screen. */
export function FloatingWhatsApp() {
  const chat = whatsappHref(WHATSAPP_HELLO);
  const ref = useRef<HTMLAnchorElement>(null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const all = [...document.querySelectorAll<HTMLElement>(".kx-home .b-wa")];
    if (!all.length || typeof IntersectionObserver === "undefined") return;
    const seen = new Set<Element>();
    const eye = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
      setShow(!seen.size && all[0].getBoundingClientRect().bottom <= 0);
    });
    all.forEach((b) => eye.observe(b));
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    const el = ref.current, from = document.querySelector(".kx-home .b-wa");
    if (!show || !el?.animate || !from || window.matchMedia?.("(prefers-reduced-motion:reduce)").matches) return;
    const a = from.getBoundingClientRect(), b = el.getBoundingClientRect();
    el.animate([{ transform: `translate(${a.left - b.left}px,${-b.top - 10}px)` }, { transform: "none" }], { duration: 650, easing: "cubic-bezier(.3,.8,.3,1)" });
  }, [show]);
  return chat && (
    <a ref={ref} className="fl" hidden={!show} href={chat} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp">
      <Icon /><span><span className="xl">Chat on </span>WhatsApp</span>
    </a>
  );
}
