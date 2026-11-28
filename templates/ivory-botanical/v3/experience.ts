"use client";

/* eslint-disable react-hooks/refs -- createElement stores refs and event callbacks without reading ref.current during render. */

import { heartClip } from "./heart-clip.ts";
import { calendarLinks } from "./calendar.ts";
import { createElement, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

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

const artwork = "/templates/ivory-botanical/v3/royal-grace/";

export function CeremonialOpening({ children, target }: { children: ReactNode; target: string }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const activated = useRef(false);
  const [phase, setPhase] = useState("closed");
  const [enhanced, setEnhanced] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setEnhanced(true), 0); return () => clearTimeout(timer); }, []);
  useEffect(() => {
    if (!root.current || !enhanced) return;
    if (phase === "open") {
      root.current.scrollIntoView({ block: "start", behavior: "instant" });
      root.current.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
      return;
    }
    const { body, documentElement } = document;
    const previous = [body.style.overflow, documentElement.style.overflow];
    const siblings = Array.from(root.current.parentElement!.children)
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== root.current && !element.matches(".story-audio, noscript"))
      .map((element) => ({ element, inert: element.inert }));
    body.style.overflow = documentElement.style.overflow = "hidden";
    siblings.forEach(({ element }) => { element.inert = true; });
    return () => {
      [body.style.overflow, documentElement.style.overflow] = previous;
      siblings.forEach(({ element, inert }) => { element.inert = inert; });
    };
  }, [phase, enhanced]);
  useEffect(() => {
    if (phase !== "opening") return;
    // Recover from stalled video or a lost ended event without trapping the guest.
    const timer = setTimeout(() => setPhase("open"), 12000);
    return () => clearTimeout(timer);
  }, [phase]);
  const finish = () => { video.current?.pause(); setPhase("open"); };
  const open = () => {
    if (activated.current) return;
    activated.current = true;
    playSong(root.current?.closest(".ivory-story")?.querySelector<HTMLAudioElement>("audio") ?? null);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(); return; }
    setPhase("opening");
    try { video.current?.play().catch(finish); } catch { finish(); }
  };
  return createElement("section", { ref: root, className: "story-opening", "data-opening": phase, "data-enhanced": enhanced, "aria-labelledby": "v3-opening-heading" },
    createElement("noscript", null, createElement("style", null, ".ivory-story .story-opening-video,.ivory-story .story-open-button{display:none!important}.ivory-story .story-opening-copy{visibility:visible!important;opacity:1!important}")),
    createElement("video", { ref: video, className: "story-opening-video", src: artwork + "demo-v3-royal-grace.mp4", poster: artwork + "opening-poster.jpg", muted: true, playsInline: true, preload: "metadata", disablePictureInPicture: true, "aria-hidden": true, onEnded: finish, onError: () => { if (activated.current) finish(); } }),
    createElement("div", { className: "story-opening-copy", inert: enhanced && phase !== "open" }, children),
    phase !== "open" && createElement("button", { type: "button", className: "story-open-button", onClick: open, disabled: phase === "opening", "aria-label": "Open invitation" }),
    phase !== "open" && createElement("button", { type: "button", className: "story-skip", onClick: () => { activated.current = true; finish(); } }, "Skip opening"),
    createElement("a", { className: "story-scroll", href: `#v3-${target}`, tabIndex: enhanced && phase !== "open" ? -1 : 0 }, "Scroll", createElement("img", { src: artwork + "chevron.svg", alt: "", width: 20, height: 20 })));
}

export function DateReveal({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const point = useRef<{ x: number; y: number } | null>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d", { willReadFrequently: true });
    if (!element || !context) return;
    const image = new Image();
    image.onload = () => { context.globalCompositeOperation = "source-over"; context.drawImage(image, 0, 0, element.width, element.height); };
    image.onerror = () => setRevealed(true);
    image.src = artwork + "scratch-coating.jpg";
    return () => { image.onload = null; image.onerror = null; };
  }, []);
  const scratch = (event: PointerEvent<HTMLCanvasElement>) => {
    const element = event.currentTarget;
    const rect = element.getBoundingClientRect();
    const next = { x: (event.clientX - rect.left) * element.width / rect.width, y: (event.clientY - rect.top) * element.height / rect.height };
    const context = element.getContext("2d");
    if (!context) { setRevealed(true); return; }
    context.globalCompositeOperation = "destination-out";
    context.lineWidth = 52; context.lineCap = "round";
    context.beginPath(); context.moveTo(point.current?.x ?? next.x, point.current?.y ?? next.y); context.lineTo(next.x, next.y); context.stroke();
    point.current = next;

  };
  return createElement("div", { className: "story-date-reveal", "data-revealed": revealed },
    createElement("span", { dangerouslySetInnerHTML: { __html: heartClip } }),
    createElement("div", { className: "story-heart" },
      createElement("div", { className: "story-date-content" }, children),
      !revealed && createElement("canvas", { ref: canvas, width: 520, height: 480, className: "story-date-cover", tabIndex: 0, role: "button", "aria-label": "Reveal the date", "aria-expanded": false,
        onKeyDown: (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setRevealed(true); } },
        onPointerDown: (event) => { event.currentTarget.setPointerCapture(event.pointerId); point.current = null; scratch(event); },
        onPointerMove: (event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) scratch(event); },
        onPointerUp: (event) => {
          point.current = null;
          const element = event.currentTarget;
          element.releasePointerCapture(event.pointerId);
          const pixels = element.getContext("2d")?.getImageData(0, 0, element.width, element.height).data;
          if (!pixels) return;
          let cleared = 0;
          for (let index = 3; index < pixels.length; index += 64) if (pixels[index] < 128) cleared++;
          if (cleared / (pixels.length / 64) > .22) setRevealed(true);
        }, onPointerCancel: () => { point.current = null; } }),
      createElement("img", { className: "story-heart-border", src: artwork + "heart-border.svg", alt: "" })),
    createElement("noscript", null, createElement("style", null, ".ivory-story .story-date-cover{display:none}")),
    createElement("p", { className: "story-sr-only", role: "status" }, revealed ? "The date is revealed." : "Scratch the heart, or focus it and press Enter to reveal the date."));
}

export function SaveDate({ title, start, end, location }: { title: string; start: string; end?: string; location: string }) {
  const links = calendarLinks({ title, start, end, location });
  return createElement("details", { className: "story-calendar" },
    createElement("summary", { className: "story-button" }, createElement("img", { src: artwork + "calendar.svg", alt: "", width: 16, height: 16 }), "Save the Date"),
    createElement("div", { className: "story-calendar-menu" }, links.map(({ name, href }) => createElement("a", { key: name, href, download: href.startsWith("data:") ? "invitation.ics" : undefined, target: href.startsWith("data:") ? undefined : "_blank", rel: "noopener noreferrer" }, name)),
      createElement("p", null, "Add this event to your calendar")));
}

export function StoryPhotos({ images }: { images: { id: string; url: string; alt: string; caption?: string }[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const start = useRef<number | null>(null);
  useEffect(() => {
    if (paused || images.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((index) => (index + 1) % images.length), 5000);
    return () => clearInterval(timer);
  }, [images.length, paused]);
  const move = (amount: number) => setActive((index) => (index + amount + images.length) % images.length);
  return createElement("div", { className: "story-carousel", role: "region", "aria-label": "Wedding photographs", onMouseEnter: () => setPaused(true), onMouseLeave: () => setPaused(false), onFocus: () => setPaused(true), onBlur: () => setPaused(false),
    onPointerDown: (event) => { start.current = event.clientX; }, onPointerUp: (event) => { if (start.current !== null && Math.abs(event.clientX - start.current) > 40) move(event.clientX < start.current ? 1 : -1); start.current = null; } },
    images.map((image, index) => createElement("figure", { key: image.id, "aria-hidden": index !== active, "data-active": index === active },
      createElement("img", { className: "story-photo-blur", src: image.url, alt: "", "aria-hidden": true, loading: "lazy" }),
      createElement("img", { className: "story-photo", src: image.url, alt: image.alt, loading: "lazy", draggable: false }), image.caption && createElement("figcaption", null, image.caption))),
    images.length > 1 && createElement("div", { className: "story-photo-controls" },
      createElement("button", { type: "button", className: "story-sr-button", onClick: () => move(-1), "aria-label": "Previous photograph" }, "Previous"),
      images.map((image, index) => createElement("button", { key: image.id, type: "button", onClick: () => setActive(index), "aria-label": `Photograph ${index + 1}`, "aria-pressed": index === active }, createElement("span", null))),
      createElement("button", { type: "button", className: "story-sr-button", onClick: () => setPaused((value) => !value) }, paused ? "Resume slideshow" : "Pause slideshow"),
      createElement("button", { type: "button", className: "story-sr-button", onClick: () => move(1), "aria-label": "Next photograph" }, "Next")));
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
      createElement("button", { type: "button", onClick: toggle, "aria-pressed": playing, "aria-controls": "v3-song",
      "aria-label": playing ? "Pause music" : failed ? "Retry music" : "Play music", "aria-describedby": failed ? "v3-song-status" : undefined },
      createElement("img", { src: artwork + (playing ? "volume-on.svg" : "volume-off.svg"), alt: "", width: 16, height: 16 })),
      createElement("audio", { id: "v3-song", ref: audio, src: url, controls: true, loop: true, preload: "none", "aria-label": "Invitation music",
      onPlay: () => { setPlaying(true); setFailed(false); }, onPause: () => setPlaying(false), onEnded: () => setPlaying(false), onError: () => { setPlaying(false); setFailed(true); } }),
    failed && createElement("span", { id: "v3-song-status", role: "status" }, "Song could not start. Use Retry music to try again."));
}
