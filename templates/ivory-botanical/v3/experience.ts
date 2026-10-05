"use client";

import { createElement, useEffect, useRef, useState, type ReactNode } from "react";

export function StoryExperience({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!root.current || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.setAttribute("data-seen", "true");
        observer.unobserve(entry.target);
      }
    }, { threshold: .12 });
    root.current.querySelectorAll("[data-chapter]").forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, []);
  // eslint-disable-next-line react-hooks/refs -- createElement passes the ref to React; it never reads ref.current.
  return createElement("div", { ref: root, className: "ivory-story" }, children);
}

export function OpeningControl({ target }: { target: string }) {
  return createElement("a", { className: "story-button", href: `#v3-${target}`, onClick: (event) => {
    event.preventDefault();
    const reveal = () => {
      const section = document.getElementById(`v3-${target}`);
      section?.scrollIntoView({ behavior: "instant" });
      (document.getElementById(`v3-${target}-heading`) ?? section)?.focus({ preventScroll: true });
    };
    const opening = event.currentTarget.closest<HTMLElement>(".story-opening");
    if (!opening?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { reveal(); return; }
    // A short, guest-triggered paper reveal. Skip and no-JS anchors remain immediate.
    const animation = opening.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(.985)" }],
      { duration: 450, easing: "ease-in" });
    animation.finished.then(reveal, reveal);
  } }, "Open invitation", createElement("span", { "aria-hidden": true }, " ↓"));
}

export function DateReveal({ children, ornament }: { children: ReactNode; ornament: ReactNode }) {
  const [revealed, setRevealed] = useState(false);
  const start = useRef<number | null>(null);
  return createElement("div", { className: "story-date-reveal", "data-revealed": revealed },
    createElement("div", { className: "story-date-content" }, children),
    // eslint-disable-next-line react-hooks/refs -- These handlers access ref.current only on pointer events.
    createElement("div", { className: "story-date-cover", "aria-hidden": true,
      onPointerDown: (event) => { start.current = event.clientX; },
      onPointerMove: (event) => {
        if (start.current !== null && Math.abs(event.clientX - start.current) > 35) { setRevealed(true); start.current = null; }
      }, onPointerUp: () => { start.current = null; }, onPointerCancel: () => { start.current = null; } }, ornament),
    createElement("button", { type: "button", className: "story-button", "aria-expanded": revealed,
      onClick: () => setRevealed(true), disabled: revealed }, revealed ? "The date is yours" : "Reveal the date"),
    createElement("noscript", null, createElement("style", null, ".story-date-cover{display:none}")));
}
