import { getViewer } from "@/lib/supabase/server";
import { SongbookIntro } from "@/components/songbook-intro";
import { SingersBoard, type BoardProfile } from "@/components/singers-board";
import { ScoutsBoard } from "@/components/scouts-board";
import Link from "next/link";
import { BOARD_FAILED, SIGNED_OUT } from "@/lib/messages";

// The front page. Anyone can see it, signed in or not:
// first what Sign my Singer is (the songbook intro), then the singers board.
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ signed_out?: string; board?: string }>;
}) {
  const { signed_out, board } = await searchParams;
  // Two tabs share this page: /?board=scouts shows scouts, anything else singers.
  const showScouts = board === "scouts";
  const { supabase, user } = await getViewer();

  // One read feeds both boards. Profiles are public to read; coins are not asked for.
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
          {showScouts ? "Scouts board" : "Singers board"}
        </h2>
        <nav className="board-tabs" aria-label="Boards">
          <Link
            href="/"
            scroll={false}
            aria-current={showScouts ? undefined : "page"}
            className={`board-tab ${showScouts ? "" : "board-tab-current"}`}
          >
            Singers
          </Link>
          <Link
            href="/?board=scouts"
            scroll={false}
            aria-current={showScouts ? "page" : undefined}
            className={`board-tab ${showScouts ? "board-tab-current" : ""}`}
          >
            Scouts
          </Link>
        </nav>
        {showScouts ? (
          <p className="text-sm opacity-70">
            Ranked by how far each scout&apos;s discoveries have risen above 100.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="notice-bad">
            {BOARD_FAILED}
          </p>
        ) : showScouts ? (
          <ScoutsBoard profiles={profiles} />
        ) : (
          <SingersBoard profiles={profiles} />
        )}
      </section>
    </main>
  );
}
