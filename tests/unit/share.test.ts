import { describe, expect, it } from "vitest";
import {
  nextMethod,
  profilePath,
  profileUrl,
  shareButtonLabel,
  shareLine,
  shareMethod,
  shareTitle,
} from "@/lib/share";

const ID = "3f2b8c1e-9d4a-4b6f-8a1c-2e5d7f9b0a1c";
const noBadWords = (text: string) => expect(text).not.toMatch(/undefined|null|NaN/);

describe("the link a singer shares", () => {
  it("points at the singer's own page", () => {
    expect(profilePath(ID)).toBe(`/singer/${ID}`);
    expect(profileUrl("https://sing.chiibitsu.com", ID)).toBe(
      `https://sing.chiibitsu.com/singer/${ID}`,
    );
  });

  it("uses the site the visitor is on, so a local link stays local", () => {
    expect(profileUrl("http://localhost:3000", ID)).toBe(`http://localhost:3000/singer/${ID}`);
  });

  it("never doubles the slash when the site address ends in one", () => {
    expect(profileUrl("https://sing.chiibitsu.com/", ID)).toBe(
      `https://sing.chiibitsu.com/singer/${ID}`,
    );
  });
});

describe("what a shared link says", () => {
  it("puts the stage name in the heading", () => {
    expect(shareTitle("Maya")).toBe("Maya · Sign my Singer");
  });

  it("falls back to the site's name when there is no stage name yet", () => {
    expect(shareTitle(null)).toBe("Sign my Singer");
    expect(shareTitle("   ")).toBe("Sign my Singer");
  });

  it("says who, where and what they are worth", () => {
    expect(shareLine({ stageName: "Maya", location: "Manila", value: 157 })).toBe(
      "Hear Maya sing, from Manila. Worth 157 coins on Sign my Singer.",
    );
  });

  it("leaves the place out when the singer gave none", () => {
    expect(shareLine({ stageName: "Maya", location: null, value: 100 })).toBe(
      "Hear Maya sing. Worth 100 coins on Sign my Singer.",
    );
  });

  it("never shows a placeholder for a profile with nothing filled in", () => {
    const text = shareLine({ stageName: undefined, location: undefined, value: 100 });
    expect(text).toBe("A new singer. Worth 100 coins on Sign my Singer.");
    noBadWords(text);
    noBadWords(shareTitle(undefined));
  });

  it("names the button for whose page it is", () => {
    expect(shareButtonLabel(true)).toBe("Share my profile");
    expect(shareButtonLabel(false)).toBe("Share this singer");
  });
});

describe("how a device shares", () => {
  it("uses the phone's share sheet when there is one", () => {
    expect(shareMethod({ hasShareSheet: true, canCopy: true })).toBe("sheet");
  });

  it("copies the link when there is no share sheet", () => {
    expect(shareMethod({ hasShareSheet: false, canCopy: true })).toBe("copy");
  });

  it("shows the link when it can do neither", () => {
    expect(shareMethod({ hasShareSheet: false, canCopy: false })).toBe("show");
  });

  it("falls back one step at a time, and always ends on showing the link", () => {
    expect(nextMethod("sheet", { canCopy: true })).toBe("copy");
    expect(nextMethod("sheet", { canCopy: false })).toBe("show");
    expect(nextMethod("copy", { canCopy: true })).toBe("show");
    expect(nextMethod("show", { canCopy: true })).toBeNull();
  });
});
