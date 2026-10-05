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
    root.current.querySelectorAll("[data-chapter], [data-reveal]").forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, []);
  // eslint-disable-next-line react-hooks/refs -- createElement passes the ref to React; it never reads ref.current.
  return createElement("div", { ref: root, className: "ivory-story" }, children);
}

export function OpeningControl({ target }: { target: string }) {
  return createElement("a", { className: "story-button", href: `#v3-${target}`, onClick: () => {
    // The anchor navigates natively. Focus follows without scripted scrolling.
    requestAnimationFrame(() => (document.getElementById(`v3-${target}-heading`) ?? document.getElementById(`v3-${target}`))?.focus({ preventScroll: true }));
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
      onClick: () => setRevealed(true),
      onPointerMove: (event) => {
        if (start.current !== null && Math.abs(event.clientX - start.current) > 35) { setRevealed(true); start.current = null; }
      }, onPointerUp: () => { start.current = null; }, onPointerCancel: () => { start.current = null; } },
      createElement("div", { className: "story-date-leaf" }, ornament), createElement("div", { className: "story-date-leaf" }, ornament),
      createElement("span", { className: "story-cover-mark" }, "A day to remember")),
    createElement("button", { type: "button", className: "story-button", "aria-expanded": revealed,
      onClick: () => setRevealed(true), disabled: revealed }, revealed ? "The date is yours" : "Reveal the date"),
    createElement("noscript", null, createElement("style", null, ".story-date-cover{display:none}")));
}

export function StoryAudio({ url, title }: { url: string; title: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => { const ready = setTimeout(() => setEnhanced(true), 0); return () => clearTimeout(ready); }, []);
  const toggle = async () => {
    if (!audio.current) return;
    if (!audio.current.paused) { audio.current.pause(); return; }
    if (audio.current.error) audio.current.load();
    try { await audio.current.play(); setFailed(false); } catch { setFailed(true); }
  };
  return createElement("aside", { className: "story-audio", "aria-label": "Invitation audio", "data-enhanced": enhanced },
    // eslint-disable-next-line react-hooks/refs -- createElement attaches this handler; only a guest click reads the audio ref.
    createElement("button", { type: "button", onClick: toggle, "aria-pressed": playing, "aria-controls": "v3-song" },
      createElement("span", { className: "story-audio-symbol", "aria-hidden": true }, playing ? "Ⅱ" : "♪"),
      createElement("span", null, playing ? "Pause our song" : "Play our song", createElement("small", null, title))),
    // eslint-disable-next-line react-hooks/refs -- React receives the ref; event handlers read it only after render.
    createElement("audio", { id: "v3-song", ref: audio, src: url, controls: true, preload: "none", "aria-label": title,
      onPlay: () => setPlaying(true), onPause: () => setPlaying(false), onEnded: () => setPlaying(false), onError: () => setFailed(true) }),
    failed && createElement("span", { role: "status" }, "Song unavailable. Try again."));
}
