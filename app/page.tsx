import Link from "next/link";

// Placeholder from the foundation. The boards lane replaces this page with
// the songbook intro and the singers board.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ signed_out?: string }>;
}) {
  const { signed_out } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      {signed_out ? (
        <p role="status" className="notice-ok">
          You&apos;re signed out. See you at the next song.
        </p>
      ) : null}
      <h1 className="text-3xl font-bold">Sign my Singer</h1>
      <p>If I wasn&apos;t an engineer, I would make a living singing.</p>
      <Link href="/sign-up" className="btn self-start">
        Join and earn coins
      </Link>
    </main>
  );
}
