import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CLIP_BUCKET,
  MAX_CLIP_BYTES,
  MAX_CLIP_SECONDS,
  clipKind,
  clipPath,
  clipProblem,
  clipPublicUrl,
  clipRefusal,
} from "@/lib/clips";

const MP4 = { mime: "video/mp4", ext: "mp4" };

describe("which files count as a video we take", () => {
  it("accepts MP4, WebM and MOV by their label", () => {
    expect(clipKind("video/mp4")?.ext).toBe("mp4");
    expect(clipKind("video/webm")?.ext).toBe("webm");
    expect(clipKind("video/quicktime")?.ext).toBe("mov");
  });

  it("ignores the extra codec note on a recording's label, and capital letters", () => {
    expect(clipKind("video/webm;codecs=vp9")?.ext).toBe("webm");
    expect(clipKind("Video/MP4 ; codecs=avc1")?.ext).toBe("mp4");
  });

  it("refuses other kinds of file", () => {
    expect(clipKind("video/x-msvideo", "a.avi")).toBeNull();
    expect(clipKind("audio/mpeg", "a.mp3")).toBeNull();
    expect(clipKind("image/png", "a.mp4")).toBeNull();
  });

  it("goes by the file name only when the label is empty", () => {
    expect(clipKind("", "Song.MOV")?.ext).toBe("mov");
    expect(clipKind("", "song.mp4")?.ext).toBe("mp4");
    expect(clipKind("", "song.txt")).toBeNull();
    expect(clipKind("", "")).toBeNull();
  });
});

describe("the reasons a clip is turned away", () => {
  it("says no to a file that is not a video", () => {
    expect(clipProblem(null, 1000, 10)).toMatch(/isn't a video/);
  });

  it("says no to an empty file", () => {
    expect(clipProblem(MP4, 0, 10)).toMatch(/empty/);
  });

  it("accepts a file of exactly 25 MB", () => {
    expect(MAX_CLIP_BYTES).toBe(25 * 1024 * 1024);
    expect(clipProblem(MP4, MAX_CLIP_BYTES, 10)).toBeNull();
  });

  it("refuses a file one byte over 25 MB and says its size", () => {
    const message = clipProblem(MP4, MAX_CLIP_BYTES + 1, 10);
    expect(message).toMatch(/25.0 MB/);
    expect(message).toMatch(/up to 25 MB/);
  });

  it("says no when the length could not be read", () => {
    expect(clipProblem(MP4, 1000, null)).toMatch(/how long/);
  });

  it("accepts a clip of exactly 30 seconds", () => {
    expect(clipProblem(MP4, 1000, MAX_CLIP_SECONDS)).toBeNull();
  });

  it("accepts a recording that measures a hair over 30 seconds", () => {
    expect(clipProblem(MP4, 1000, 30.03)).toBeNull();
    expect(clipProblem(MP4, 1000, 30.5)).toBeNull();
  });

  it("refuses a clip past the half-second allowance and names its length", () => {
    expect(clipProblem(MP4, 1000, 30.51)).toMatch(/31 seconds long/);
    expect(clipProblem(MP4, 1000, 90)).toMatch(/90 seconds long/);
  });

  it("checks the file type before anything else", () => {
    expect(clipProblem(null, 0, null)).toMatch(/isn't a video/);
  });
});

describe("where a clip is kept", () => {
  it("puts the file inside a folder named after the singer", () => {
    expect(clipPath("user-1", "mp4", 1700000000000)).toBe(
      "user-1/1700000000000.mp4",
    );
  });

  it("uses the current time when none is given", () => {
    expect(clipPath("user-1", "webm")).toMatch(/^user-1\/\d+\.webm$/);
  });
});

describe("the public web address of a clip", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds the address from the storage URL", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    expect(clipPublicUrl("user-1/5.mp4")).toBe(
      `https://abc.supabase.co/storage/v1/object/public/${CLIP_BUCKET}/user-1/5.mp4`,
    );
  });

  it("does not double up a trailing slash", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co/");
    expect(clipPublicUrl("u/5.mp4")).toBe(
      "https://abc.supabase.co/storage/v1/object/public/clips/u/5.mp4",
    );
  });

  it("makes odd characters in the path safe", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abc.supabase.co");
    expect(clipPublicUrl("a b/c#d.mp4")).toMatch(/clips\/a%20b\/c%23d\.mp4$/);
  });

  it("gives nothing when the storage URL is not set", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(clipPublicUrl("u/5.mp4")).toBeNull();
  });
});

describe("plain words for each database refusal on clips", () => {
  const codes = ["not_signed_in", "not_your_file", "no_file", "no_profile", "no_clip"];

  it("gives a plain sentence for every known code", () => {
    for (const code of codes) {
      const text = clipRefusal(code);
      expect(text.length).toBeGreaterThan(10);
      expect(text).toMatch(/[.]$/);
      expect(text).not.toMatch(/undefined|null/);
    }
  });

  it("uses the same wording for the two missing-file codes", () => {
    expect(clipRefusal("not_your_file")).toBe(clipRefusal("no_file"));
  });

  it("falls back to a kind generic line for an unknown or missing code", () => {
    expect(clipRefusal("???")).toMatch(/Something went wrong/);
    expect(clipRefusal(undefined)).toMatch(/Something went wrong/);
  });
});
