import Link from "next/link";
import { getViewer } from "@/lib/supabase/server";
import { SingersBoard, type BoardProfile } from "@/components/singers-board";
import { ScoutsBoard } from "@/components/scouts-board";
import { BOARD_FAILED } from "@/lib/messages";

// The boards page. Anyone can see it, signed in or not.
// Two tabs share it: /boards shows singers, /boards?board=scouts shows scouts.
export default async function BoardsPage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string }>;
}) {
  const { board } = await searchParams;
  const showScouts = board === "scouts";
  const { supabase } = await getViewer();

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
      <section className="boards" aria-labelledby="boards-heading">
        <h1 id="boards-heading" className="boards-heading">
          {showScouts ? "Scouts board" : "Singers board"}
        </h1>
        <nav className="board-tabs" aria-label="Boards">
          <Link
            href="/boards"
            scroll={false}
            aria-current={showScouts ? undefined : "page"}
            className={`board-tab ${showScouts ? "" : "board-tab-current"}`}
          >
            Singers
          </Link>
          <Link
            href="/boards?board=scouts"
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
