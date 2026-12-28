"use client";

import { useEffect } from "react";

/** The bar: which chapter we are in, and how far down the page, told by the three colours of his headband. */
export default function Motion() {
  useEffect(() => {
    const slots = [...document.querySelectorAll<HTMLAnchorElement>(".slot")], bands = [...document.querySelectorAll<HTMLElement>(".band i")];
    const spy = new IntersectionObserver(entries => entries.forEach(entry => { const slot = slots.find(s => s.hash === `#${entry.target.id}`); if (entry.isIntersecting) slot?.setAttribute("aria-current", "true"); else slot?.removeAttribute("aria-current"); }), { rootMargin: "-50% 0px -49%" });
    slots.forEach(slot => { const section = document.querySelector(slot.hash); if (section) spy.observe(section); });
    let frame = 0; const update = () => { frame = 0; const share = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) * 3; bands.forEach((band, i) => { band.style.scale = `${Math.min(1, Math.max(0, share - i))} 1`; }); };
    const scroll = () => { frame ||= requestAnimationFrame(update); }; update(); addEventListener("scroll", scroll, { passive: true });
    return () => { spy.disconnect(); cancelAnimationFrame(frame); removeEventListener("scroll", scroll); };
  }, []);
  return null;
}
