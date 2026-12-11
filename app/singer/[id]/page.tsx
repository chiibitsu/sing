// Placeholder from the foundation. The boards lane replaces this page.
export default async function SingerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold">Singer</h1>
      <p className="mt-2 text-sm opacity-70">{id}</p>
    </main>
  );
}
