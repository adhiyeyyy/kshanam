import Link from "next/link";

export function Emblem({ className = "" }: { className?: string }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">
    <path d="M24 37C9 28 10 17 16 13c5 3 8 11 8 24Zm0 0c15-9 14-20 8-24-5 3-8 11-8 24Zm0-1C14 23 19 12 24 8c5 4 10 15 0 28ZM24 38C10 36 6 27 7 21c8 0 15 6 17 17Zm0 0c14-2 18-11 17-17-8 0-15 6-17 17Z" stroke="currentColor" strokeWidth="1" />
  </svg>;
}

export function Wordmark({ href = "/", studio = false }: { href?: string; studio?: boolean }) {
  return <Link className="wordmark" href={href} aria-label={studio ? "Kshanam studio home" : "Kshanam home"}>
    <Emblem /><span>Kshanam{studio && <small>STUDIO</small>}</span>
  </Link>;
}

export function Arrow() {
  return <span aria-hidden="true" className="action-arrow">↗</span>;
}
