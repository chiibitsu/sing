import { afterEach, describe, expect, it, vi } from "vitest";
import { coverMoment, coverPath, coverPublicUrl, coverSize } from "@/lib/covers";

const ID = "3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f9b0a1c";

describe("where a cover lives", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is one file in the singer's own folder", () => {
    expect(coverPath(ID)).toBe(`${ID}/cover.jpg`);
  });

  it("has a public address built from the project's address", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co/");
    expect(coverPublicUrl(ID)).toBe(
      `https://example.supabase.co/storage/v1/object/public/covers/${ID}/cover.jpg`,
    );
  });

  it("has no address when the project's address is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(coverPublicUrl(ID)).toBeNull();
  });
});

describe("which moment of the clip the cover shows", () => {
  it("is one second in for a normal clip", () => {
    expect(coverMoment(30)).toBe(1);
    expect(coverMoment(2)).toBe(1);
  });

  it("is the middle of a very short clip", () => {
    expect(coverMoment(1)).toBe(0.5);
  });

  it("is the start when the length is unknown or makes no sense", () => {
    expect(coverMoment(null)).toBe(0);
    expect(coverMoment(Infinity)).toBe(0);
    expect(coverMoment(NaN)).toBe(0);
    expect(coverMoment(-3)).toBe(0);
  });
});

describe("how big a cover is", () => {
  it("shrinks a wide phone video to fit, keeping its shape", () => {
    expect(coverSize(1920, 1080)).toEqual({ width: 1200, height: 675 });
  });

  it("shrinks a tall phone video by its height", () => {
    expect(coverSize(1080, 1920)).toEqual({ width: 675, height: 1200 });
  });

  it("never makes a small video bigger", () => {
    expect(coverSize(640, 360)).toEqual({ width: 640, height: 360 });
  });

  it("gives nothing for a video with no size", () => {
    expect(coverSize(0, 0)).toBeNull();
    expect(coverSize(NaN, 720)).toBeNull();
  });
});
