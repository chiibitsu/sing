import { getViewer } from "@/lib/supabase/server";
import { SongbookIntro } from "@/components/songbook-intro";
import { SingersBoard, type BoardProfile } from "@/components/singers-board";
import { BOARD_FAILED, SIGNED_OUT } from "@/lib/messages";

// The front page. Anyone can see it, signed in or not:
// first what Sign my Singer is (the songbook intro), then the singers board.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ signed_out?: string }>;
}) {
  const { signed_out } = await searchParams;
  const { supabase, user } = await getViewer();

  // One read feeds the board. Profiles are public to read; coins are not asked for.
  const { data, error } = await supabase
    .from("profiles")
    .select("id, stage_name, location, value, held_by, discovered_by")
    .order("value", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1000)
    .returns<BoardProfile[]>();
  const profiles = data ?? [];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      {signed_out ? (
        <p role="status" className="notice-ok">
          {SIGNED_OUT}
        </p>
      ) : null}

      <SongbookIntro isSignedIn={Boolean(user)} />

      <section className="boards" aria-labelledby="boards-heading">
        <h2 id="boards-heading" className="boards-heading">
          Singers board
        </h2>
        {error ? (
          <p role="alert" className="notice-bad">
            {BOARD_FAILED}
          </p>
        ) : (
          <SingersBoard profiles={profiles} />
        )}
      </section>
    </main>
  );
}
