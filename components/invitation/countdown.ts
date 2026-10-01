"use client";

import { createElement as h, useEffect, useState } from "react";

export function countdownUnits(target: string, now: number) {
  const seconds = Math.max(0, Math.floor((Date.parse(target) - now) / 1000));
  return [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60];
}

export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => { clearTimeout(initial); clearInterval(interval); };
  }, []);
  const units = now === null ? null : countdownUnits(target, now);
  return h("div", null,
    h("dl", { className: "ivory-countdown", role: "timer", "aria-live": "off", "aria-label": "Time until the celebration" },
      ["Days", "Hours", "Minutes", "Seconds"].map((label, index) => h("div", { key: label },
        h("dt", null, label), h("dd", null, units ? String(units[index]).padStart(2, "0") : "—")))),
    h("p", { className: "ivory-countdown-note" }, now !== null && Date.parse(target) <= now
      ? "The day has arrived. Let love be celebrated." : "Every moment brings us closer."));
}
