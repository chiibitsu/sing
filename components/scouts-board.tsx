import Link from "next/link";
import { STARTING_VALUE } from "@/lib/coins";
import { NO_SCOUTS, nameOf } from "@/lib/messages";
import type { BoardProfile } from "@/components/singers-board";

export type ScoutRow = {
  id: string;
  name: string;
  discoveries: number;
  rise: number;
};

// Scouts ranked by how far their discoveries have risen.
// For each scout: add up (current value - 100) over every singer they
// discovered. Values are whole numbers, so the sums are too.
export function rankScouts(profiles: BoardProfile[]): ScoutRow[] {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const rows = new Map<string, ScoutRow>();
  for (const singer of profiles) {
    if (!singer.discovered_by) continue;
    const row = rows.get(singer.discovered_by) ?? {
      id: singer.discovered_by,
      name: nameOf(byId.get(singer.discovered_by)?.stage_name),
      discoveries: 0,
      rise: 0,
    };
    row.discoveries += 1;
    row.rise += singer.value - STARTING_VALUE;
    rows.set(row.id, row);
  }
  return [...rows.values()].sort(
    (a, b) => b.rise - a.rise || b.discoveries - a.discoveries,
  );
}

export function ScoutsBoard({ profiles }: { profiles: BoardProfile[] }) {
  const scouts = rankScouts(profiles);

  if (scouts.length === 0) {
    return <p className="board-empty">{NO_SCOUTS}</p>;
  }

  return (
    <ol className="board">
      {scouts.map((scout, index) => (
        <li key={scout.id}>
          <Link href={`/singer/${scout.id}`} className="board-row">
            <span className="board-rank">{index + 1}</span>
            <span className="board-who">
              <span className="board-name">{scout.name}</span>
              <span className="board-location">
                Discovered {scout.discoveries}{" "}
                {scout.discoveries === 1 ? "singer" : "singers"}
              </span>
            </span>
            <span className="board-status">Discoveries rose by</span>
            <span className="board-value" aria-label={`Rise ${scout.rise}`}>
              {scout.rise}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
