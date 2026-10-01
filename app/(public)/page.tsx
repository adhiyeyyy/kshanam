import Link from "next/link";

export default function HomePage() {
  return (
    <main>
      <h1>Kshanam</h1>
      <p>Our invitation service is being prepared.</p>
      <nav aria-label="Main navigation"><Link href="/templates">Templates</Link></nav>
    </main>
  );
}
