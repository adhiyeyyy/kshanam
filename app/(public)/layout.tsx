import type { ReactNode } from "react";
import Link from "next/link";
import { Wordmark } from "@/components/product/brand";
import "@/components/product/product.css";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <div className="site product-ui">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="site-header page-width">
      <Wordmark />
      <nav aria-label="Main navigation"><Link href="/templates">The collection</Link><Link className="header-link" href="/#how-it-works">Our process</Link></nav>
    </header>
    {children}
    <footer className="site-footer page-width">
      <div><Wordmark /><p>Thoughtfully made.<br />Beautifully shared.</p></div>
      <nav aria-label="Footer navigation"><Link href="/templates">Explore the collection</Link><Link href="/#how-it-works">How it works</Link></nav>
      <p className="footer-note">Wedding invitations, made personal.<br /><span>© {new Date().getFullYear()} Kshanam</span></p>
    </footer>
  </div>;
}
