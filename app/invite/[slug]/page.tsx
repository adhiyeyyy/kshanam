export default async function InvitationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  return (
    <main>
      <h1>Invitation</h1>
      <p>Resolved invitation slug: <span className="break-all">{slug}</span></p>
      <p>Invitation content is not available yet.</p>
    </main>
  );
}
