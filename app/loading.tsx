// Shown at once while the next page is being fetched, so every click gets
// an immediate answer.
export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <p role="status" className="text-sm opacity-70">
        One moment…
      </p>
    </main>
  );
}
