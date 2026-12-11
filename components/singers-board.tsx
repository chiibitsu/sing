import Link from "next/link";
import type { Profile } from "@/lib/supabase/server";
import { DISCOVER_ME_FIRST, NO_SINGERS, nameOf, signedTo } from "@/lib/messages";

// The few profile fields the boards need. Coins are left out on purpose.
export type BoardProfile = Pick<
  Profile,
  "id" | "stage_name" | "location" | "value" | "held_by" | "discovered_by"
>;

// Singers ranked by value, highest first. Only people who finished their
// profile (they have a stage name) are listed.
export function rankSingers(profiles: BoardProfile[]): BoardProfile[] {
  return profiles
    .filter((p) => p.stage_name && p.stage_name.trim())
    .sort((a, b) => b.value - a.value);
}

export function SingersBoard({ profiles }: { profiles: BoardProfile[] }) {
  const singers = rankSingers(profiles);
  // To say "Signed to <name>" we look the holder up in the same list.
  const byId = new Map(profiles.map((p) => [p.id, p]));

  if (singers.length === 0) {
    return <p className="board-empty">{NO_SINGERS}</p>;
  }

  return (
    <ol className="board">
      {singers.map((singer, index) => {
        const holder = singer.held_by ? byId.get(singer.held_by) : null;
        return (
          <li key={singer.id}>
            <Link href={`/singer/${singer.id}`} className="board-row">
              <span className="board-rank">{index + 1}</span>
              <span className="board-who">
                <span className="board-name">{singer.stage_name}</span>
                <span className="board-location">{singer.location}</span>
              </span>
              <span className="board-status">
                {singer.discovered_by === null
                  ? DISCOVER_ME_FIRST
                  : singer.held_by
                    ? signedTo(nameOf(holder?.stage_name))
                    : "Free to sign"}
              </span>
              <span className="board-value" aria-label={`Value ${singer.value}`}>
                {singer.value}
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
