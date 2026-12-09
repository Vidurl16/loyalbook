"use client";

import { useEffect } from "react";

const STAGGER_MS = 90;
const MAX_STAGGER = 6;

/**
 * Reveals [data-reveal] elements as they scroll into view (see "Scroll reveal" in globals.css).
 * Elements that enter together are staggered, so a row of cards arrives one after another.
 * Mounted once, it also picks up content that appears later (client navigation, loaded data).
 */
export function ScrollReveal() {
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        entering.forEach((e, n) => {
          const el = e.target as HTMLElement;
          const own = Number(el.dataset.revealDelay ?? 0);
          el.style.setProperty("--reveal-delay", `${own + Math.min(n, MAX_STAGGER) * STAGGER_MS}ms`);
          el.classList.add("is-visible");
          io.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
    );

    const seen = new WeakSet<Element>();
    let ready = false;
    const scan = () => {
      document.querySelectorAll<HTMLElement>("[data-reveal-stagger]").forEach((list) => {
        for (const child of Array.from(list.children)) {
          if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", list.dataset.revealStagger || "up");
        }
      });
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        // On first load, whatever is already on screen stays as it was painted.
        if (!ready) {
          const r = el.getBoundingClientRect();
          if (r.top < window.innerHeight && r.bottom > 0) {
            el.classList.add("is-visible");
            el.style.animation = "none";
            return;
          }
        }
        io.observe(el);
      });
    };

    scan();
    ready = true;
    root.classList.add("reveal-on");

    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(frame);
      root.classList.remove("reveal-on");
    };
  }, []);

  return null;
}
