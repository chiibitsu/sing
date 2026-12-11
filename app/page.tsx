import Link from "next/link";
import { getViewer } from "@/lib/supabase/server";
import { SongbookIntro } from "@/components/songbook-intro";
import styles from "@/components/songbook-carousel.module.css";
import { SEE_BOARDS, SIGNED_OUT } from "@/lib/messages";

// The front page.
// Everyone sees the songbook carousel here, signed in or not, with one
// quiet link to the boards. For someone already signed in, the last card's
// button leads to the boards instead of to sign-up.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ signed_out?: string }>;
}) {
  const { signed_out } = await searchParams;
  const { user } = await getViewer();

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      {/* Shown once, right after signing out. */}
      {signed_out ? (
        <p role="status" className="notice-ok">
          {SIGNED_OUT}
        </p>
      ) : null}

      <SongbookIntro signedIn={Boolean(user)} />

      <Link href="/boards" className={styles.quietLink}>
        {SEE_BOARDS}
      </Link>
    </main>
  );
}
