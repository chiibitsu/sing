import { describe, expect, it } from "vitest";
import { rankSingers, type BoardProfile } from "@/components/singers-board";
import { rankScouts } from "@/components/scouts-board";
import { NO_NAME } from "@/lib/messages";

function person(id: string, over: Partial<BoardProfile> = {}): BoardProfile {
  return {
    id,
    stage_name: id,
    location: "Manila",
    value: 100,
    held_by: null,
    discovered_by: null,
    ...over,
  };
}

describe("the singers board", () => {
  it("puts the highest value first", () => {
    const board = rankSingers([
      person("low", { value: 100 }),
      person("high", { value: 157 }),
      person("mid", { value: 125 }),
    ]);
    expect(board.map((p) => p.id)).toEqual(["high", "mid", "low"]);
  });

  it("leaves off people who have no stage name yet", () => {
    const board = rankSingers([
      person("a", { stage_name: null, value: 500 }),
      person("b", { stage_name: "Bea", value: 100 }),
    ]);
    expect(board.map((p) => p.id)).toEqual(["b"]);
  });

  it("treats a stage name of only spaces as no name", () => {
    expect(rankSingers([person("a", { stage_name: "   " })])).toEqual([]);
    expect(rankSingers([person("a", { stage_name: "" })])).toEqual([]);
  });

  it("keeps people with the same value in the order they came in", () => {
    const board = rankSingers([
      person("first", { value: 125 }),
      person("second", { value: 125 }),
      person("third", { value: 125 }),
    ]);
    expect(board.map((p) => p.id)).toEqual(["first", "second", "third"]);
  });

  it("does not rearrange the list it was given", () => {
    const input = [person("a", { value: 100 }), person("b", { value: 200 })];
    rankSingers(input);
    expect(input.map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("gives an empty board when there is nobody", () => {
    expect(rankSingers([])).toEqual([]);
  });
});

describe("the scouts board", () => {
  it("scores a scout as the sum of (value - 100) over the singers they discovered", () => {
    const rows = rankScouts([
      person("scout"),
      person("s1", { value: 125, discovered_by: "scout" }),
      person("s2", { value: 157, discovered_by: "scout" }),
      person("s3", { value: 100, discovered_by: "scout" }),
    ]);
    expect(rows).toEqual([
      { id: "scout", name: "scout", discoveries: 3, rise: 82 },
    ]);
  });

  it("keeps the score a whole number", () => {
    const rows = rankScouts([
      person("scout"),
      person("s1", { value: 157, discovered_by: "scout" }),
      person("s2", { value: 196, discovered_by: "scout" }),
    ]);
    expect(Number.isInteger(rows[0].rise)).toBe(true);
    expect(rows[0].rise).toBe(153);
  });

  it("puts the scout with the bigger rise first", () => {
    const rows = rankScouts([
      person("ana"),
      person("ben"),
      person("s1", { value: 125, discovered_by: "ana" }),
      person("s2", { value: 200, discovered_by: "ben" }),
    ]);
    expect(rows.map((r) => r.id)).toEqual(["ben", "ana"]);
  });

  it("breaks a tie in rise by who discovered more singers", () => {
    const rows = rankScouts([
      person("ana"),
      person("ben"),
      person("s1", { value: 150, discovered_by: "ana" }),
      person("s2", { value: 125, discovered_by: "ben" }),
      person("s3", { value: 125, discovered_by: "ben" }),
    ]);
    // Both rose by 50; Ben found two singers, Ana found one.
    expect(rows.map((r) => r.id)).toEqual(["ben", "ana"]);
  });

  it("does not list a scout who has discovered nobody", () => {
    const rows = rankScouts([person("idle"), person("lone")]);
    expect(rows).toEqual([]);
  });

  it("shows a placeholder name for a scout with no stage name", () => {
    const rows = rankScouts([
      person("scout", { stage_name: null }),
      person("s1", { value: 110, discovered_by: "scout" }),
    ]);
    expect(rows[0].name).toBe(NO_NAME);
  });

  it("gives an empty board when there is nobody", () => {
    expect(rankScouts([])).toEqual([]);
  });
});
