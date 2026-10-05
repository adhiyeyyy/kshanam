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

// Both controls call this synchronously from their trusted activation handler.
function playSong(audio: HTMLAudioElement | null) {
  if (!audio || !audio.paused) return;
  try {
    if (audio.error) audio.load();
    audio.play().catch(() => audio.dispatchEvent(new Event("error")));
  } catch { audio.dispatchEvent(new Event("error")); }
}

export function CeremonialOpening({ children, monogram, ornament, target, withMusic }: {
  children: ReactNode; monogram: string; ornament: ReactNode; target: string; withMusic: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const activated = useRef(false);
  const [phase, setPhase] = useState("closed");
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => {
    const ready = window.setTimeout(() => setEnhanced(true), 0);
    return () => window.clearTimeout(ready);
  }, []);
  useEffect(() => {
    if (phase === "open" || !root.current) return;
    const { body, documentElement } = document;
    const bodyOverflow = body.style.overflow;
    const htmlOverflow = documentElement.style.overflow;
    const siblings = Array.from(root.current.parentElement!.children)
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== root.current && !element.matches(".story-audio, noscript"))
      .map((element) => ({ element, inert: element.inert }));
    body.style.overflow = "hidden";
    documentElement.style.overflow = "hidden";
    siblings.forEach(({ element }) => { element.inert = true; });
    return () => {
      body.style.overflow = bodyOverflow;
      documentElement.style.overflow = htmlOverflow;
      siblings.forEach(({ element, inert }) => { element.inert = inert; });
    };
  }, [phase]);
  const finish = () => {
    setPhase("open");
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true }));
  };
  useEffect(() => {
    if (phase !== "opening") return;
    // Animation completion normally releases the overlay at 3.6s; recover if that event is lost.
    const fallback = window.setTimeout(() => {
      setPhase("open");
      root.current?.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
    }, 3800);
    return () => window.clearTimeout(fallback);
  }, [phase]);
  const open = () => {
    if (activated.current) return;
    activated.current = true;
    // Never await, defer, or couple this request to animation completion.
    playSong(root.current?.closest(".ivory-story")?.querySelector<HTMLAudioElement>("audio") ?? null);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else setPhase("opening");
  };
  const skip = () => { activated.current = true; finish(); };
  // eslint-disable-next-line react-hooks/refs -- React attaches the ref; handlers only read it after activation.
  return createElement("section", { ref: root, className: "story-opening", "data-opening": phase, "data-enhanced": enhanced, "aria-labelledby": "v3-opening-heading" },
    createElement("noscript", null, createElement("style", null, ".story-doorway{display:none!important}.story-opening-copy{visibility:visible!important}")),
    createElement("a", { className: "story-skip story-opening-fallback", href: `#v3-${target}` }, "Skip opening"),
    createElement("div", { className: "story-opening-copy", inert: enhanced && phase !== "open" }, children),
    // eslint-disable-next-line react-hooks/refs -- React stores this animation handler; finish reads the ref only after the event.
    phase !== "open" && createElement("div", { className: "story-doorway", role: "region", "aria-label": "Open your invitation",
      onAnimationEnd: (event) => { if (event.target === event.currentTarget && event.animationName === "story-doorway-exit") finish(); } },
      createElement("div", { className: "story-opening-light", "aria-hidden": true }),
      ...["left", "right"].map((side) => createElement("div", { key: side, className: `story-door story-door-${side}`, "aria-hidden": true },
        createElement("div", { className: "story-door-inlay" }, ornament))),
      // eslint-disable-next-line react-hooks/refs -- React stores this click handler without calling it during render.
      createElement("button", { className: "story-skip", type: "button", onClick: skip }, "Skip opening"),
      createElement("div", { className: "story-opening-seal" },
        createElement("p", { className: "story-opening-wordmark", "aria-hidden": true }, "KSHANAM"),
        // eslint-disable-next-line react-hooks/refs -- The trusted click handler accesses refs only on activation.
        createElement("button", { type: "button", className: "story-seal-button", onClick: open, disabled: phase !== "closed", "aria-label": "Open invitation" },
          createElement("span", { className: "story-seal-monogram", "aria-hidden": true }, monogram),
          createElement("span", { className: "story-seal-caption", "aria-hidden": true }, "Tap to open")),
        createElement("p", { className: "story-opening-sound" }, "Open invitation", withMusic && createElement("span", null, "An invitation, a little music"))),
      createElement("div", { className: "story-opening-particles", "aria-hidden": true },
        ...Array.from({ length: 14 }, (_, index) => createElement("i", { key: index, style: {
          "--x": `${Math.cos(index * 2.4) * (90 + index * 11)}px`, "--y": `${Math.sin(index * 2.4) * (90 + index * 11)}px`, "--delay": `${index % 4 * 60}ms`,
        } as React.CSSProperties })))));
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

export function StoryAudio({ url }: { url: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => { const ready = setTimeout(() => setEnhanced(true), 0); return () => clearTimeout(ready); }, []);
  useEffect(() => { const element = audio.current; return () => element?.pause(); }, []);
  const toggle = () => {
    if (!audio.current) return;
    if (!audio.current.paused) audio.current.pause();
    else playSong(audio.current);
  };
  return createElement("aside", { className: "story-audio", "aria-label": "Invitation audio", "data-enhanced": enhanced },
    // eslint-disable-next-line react-hooks/refs -- createElement attaches this handler; only a guest click reads the audio ref.
    createElement("button", { type: "button", onClick: toggle, "aria-pressed": playing, "aria-controls": "v3-song",
      "aria-label": playing ? "Pause music" : failed ? "Retry music" : "Play music", "aria-describedby": failed ? "v3-song-status" : undefined },
      createElement("span", { className: "story-audio-symbol", "aria-hidden": true }, playing ? "Ⅱ" : failed ? "↻" : "♪")),
    // eslint-disable-next-line react-hooks/refs -- React receives the ref; event handlers read it only after render.
    createElement("audio", { id: "v3-song", ref: audio, src: url, controls: true, loop: true, preload: "none", "aria-label": "Invitation music",
      onPlay: () => { setPlaying(true); setFailed(false); }, onPause: () => setPlaying(false), onEnded: () => setPlaying(false), onError: () => { setPlaying(false); setFailed(true); } }),
    failed && createElement("span", { id: "v3-song-status", role: "status" }, "Song could not start. Use Retry music to try again."));
}
