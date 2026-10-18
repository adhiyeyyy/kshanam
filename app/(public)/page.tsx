import Link from "next/link";
import { Emblem, Arrow } from "@/components/product/brand";
import { TemplateArt } from "@/components/product/template-art";

export default function HomePage() {
  return <main id="main-content">
    <section className="home-hero page-width" aria-labelledby="hero-title">
      <div className="hero-copy">
        <p className="eyebrow">A WEDDING. A STORY. A KSHANAM.</p>
        <h1 id="hero-title">Your beginning,<br /><em>beautifully shared.</em></h1>
        <p className="hero-description">A considered invitation for a celebration like no other. Designed with care, made personal, and shared with everyone you love.</p>
        <Link className="ui-button button-primary" href="/templates">Find your invitation <Arrow /></Link>
        <p className="hero-footnote">Digital invitations. A personal touch.</p>
      </div>
      <Link className="hero-art-link" href="/templates/ivory-botanical" aria-label="Preview Ivory Botanical v3"><TemplateArt /></Link>
    </section>
    <section className="brand-intro page-width" aria-labelledby="intro-title">
      <Emblem /><p className="eyebrow">MADE FOR YOUR MOMENT</p>
      <h2 id="intro-title">The first glimpse of<br />a day to remember.</h2>
      <p>From the names that belong together to the places you’ll gather, every detail deserves a beautiful home.</p>
    </section>
    <section className="featured-section page-width" aria-labelledby="featured-title">
      <div className="section-heading"><div><p className="eyebrow">THE COLLECTION</p><h2 id="featured-title">Quietly distinctive.</h2></div><Link className="text-link" href="/templates">View the collection <Arrow /></Link></div>
      <div className="featured-template"><Link href="/templates/ivory-botanical" aria-label="Explore Ivory Botanical v3" className="featured-art"><TemplateArt compact /></Link>
        <div className="featured-copy"><span className="collection-label">OUR FIRST DESIGN</span><h3>Ivory Botanical v3</h3><p>Ceremonial doors, warm ivory, and graceful typography. A personal story that unfolds with every chapter.</p><div className="template-details"><span>Ceremonial</span><span>Timeless</span><span>Warm ivory</span></div><Link className="ui-button button-secondary" href="/templates/ivory-botanical">Preview the invitation <Arrow /></Link></div>
      </div>
    </section>
    <section className="process-section page-width" id="how-it-works" aria-labelledby="process-title">
      <div className="section-heading"><div><p className="eyebrow">FROM YOUR STORY TO THEIR SCREEN</p><h2 id="process-title">A little guidance.<br />A lovely beginning.</h2></div><p>We take care of the details.<br />You enjoy the moment.</p></div>
      <ol className="process-grid">
        <li><span className="process-number">01</span><h3>Choose your design</h3><p>Explore the collection and find a style that feels like you.</p></li>
        <li><span className="process-number">02</span><h3>Make it personal</h3><p>Our team brings your names, celebration details, photographs, and words together.</p></li>
        <li><span className="process-number">03</span><h3>Share the joy</h3><p>Review your invitation, then share one simple link with your guests.</p></li>
      </ol>
    </section>
    <section className="why-section" aria-labelledby="why-title"><div className="page-width why-grid"><div><p className="eyebrow">THE KSHANAM APPROACH</p><h2 id="why-title">Less noise.<br /><em>More meaning.</em></h2></div><div className="why-details">
      <article><h3>Considered by design</h3><p>Refined layouts that give your story room to breathe.</p></article>
      <article><h3>A human touch</h3><p>Staff-assisted setup, with care for the details that make it yours.</p></article>
      <article><h3>Easy to be there</h3><p>Dates, venues, and directions, beautifully clear on a guest’s phone.</p></article>
    </div></div></section>
    <section className="closing-cta page-width"><p className="eyebrow">LET’S BEGIN WITH SOMETHING BEAUTIFUL</p><h2>One day. Your way.</h2><Link className="ui-button button-primary" href="/templates">Explore invitations <Arrow /></Link></section>
  </main>;
}
