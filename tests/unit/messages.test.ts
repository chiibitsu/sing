import { describe, expect, it } from "vitest";
import { signMessage, type SignAnswer } from "@/lib/sign-messages";
import {
  NO_NAME,
  coins,
  discoveredBy,
  nameOf,
  outbidMessage,
  signedTo,
  worthNow,
} from "@/lib/messages";

const noBadWords = (text: string) => expect(text).not.toMatch(/undefined|null|NaN/);

describe("what the signing button says after the database answers", () => {
  it("says what you paid and what the singer is worth now", () => {
    const text = signMessage({ ok: true, paid: 125, new_value: 157, singer_name: "Maya" });
    expect(text).toBe("You signed Maya for 125. Maya is worth 157 now.");
  });

  it("adds the discovery line on a first signing", () => {
    const text = signMessage({
      ok: true,
      paid: 100,
      new_value: 125,
      first: true,
      singer_name: "Maya",
    });
    expect(text).toBe(
      "You signed Maya for 100. Maya is worth 125 now. You discovered Maya first, for good.",
    );
  });

  it("capitalises the name at the start of the second sentence", () => {
    const text = signMessage({ ok: true, paid: 1, new_value: 2, singer_name: "maya" });
    expect(text).toContain("You signed maya for 1. Maya is worth 2 now.");
  });

  it("gives a plain sentence for every refusal code", () => {
    const cases: [SignAnswer, string][] = [
      [{ ok: false, code: "not_signed_in" }, "Sign in to sign a singer."],
      [{ ok: false, code: "self" }, "That's you."],
      [{ ok: false, code: "already_yours", singer_name: "Maya" }, "You already hold Maya."],
      [{ ok: false, code: "too_fast" }, "Easy. One signing every 5 seconds."],
      [{ ok: false, code: "no_singer" }, "We couldn't find that singer."],
    ];
    for (const [answer, expected] of cases) {
      expect(signMessage(answer)).toBe(expected);
    }
  });

  it("says how many more coins you need", () => {
    expect(signMessage({ ok: false, code: "short", need: 31 })).toBe(
      "You need 31 more coins.",
    );
    expect(signMessage({ ok: false, code: "short", need: 2 })).toBe(
      "You need 2 more coins.",
    );
  });

  it("says '1 more coin' when only one is missing", () => {
    expect(signMessage({ ok: false, code: "short", need: 1 })).toBe(
      "You need 1 more coin.",
    );
  });

  it("tells you the new price when someone beat you to it", () => {
    expect(signMessage({ ok: false, code: "beaten", price: 157 })).toBe(
      "Someone just beat you to it. The price is now 157.",
    );
  });

  it("tells you the new price and that you were not charged when the price changed", () => {
    const text = signMessage({ ok: false, code: "price_changed", price: 196 });
    expect(text).toContain("You were not charged.");
    expect(text).toContain("The price is now 196.");
  });

  it("reassures you that nothing was charged on an unknown code", () => {
    expect(signMessage({ ok: false, code: "weird" })).toBe(
      "Something went wrong and you were not charged. Try again.",
    );
    expect(signMessage({ ok: false })).toMatch(/not charged/);
  });

  it("uses the database's name first, then the page's name, then 'this singer'", () => {
    const base = { ok: false, code: "already_yours" } as const;
    expect(signMessage({ ...base, singer_name: "Maya" }, "Page Name")).toBe("You already hold Maya.");
    expect(signMessage({ ...base, singer_name: null }, "Page Name")).toBe("You already hold Page Name.");
    expect(signMessage({ ...base, singer_name: "  " }, "  Page Name ")).toBe("You already hold Page Name.");
    expect(signMessage(base)).toBe("You already hold this singer.");
    expect(signMessage(base, null)).toBe("You already hold this singer.");
  });

  it("says 'This singer' with a capital in a success with no name at all", () => {
    const text = signMessage({ ok: true, paid: 100, new_value: 125 });
    expect(text).toBe("You signed this singer for 100. This singer is worth 125 now.");
  });

  it("never says 'undefined' or 'null' for complete answers", () => {
    const answers: SignAnswer[] = [
      { ok: true, paid: 100, new_value: 125, singer_name: "Maya" },
      { ok: true, paid: 100, new_value: 125, first: true },
      { ok: false, code: "not_signed_in" },
      { ok: false, code: "self" },
      { ok: false, code: "already_yours" },
      { ok: false, code: "short", need: 31 },
      { ok: false, code: "beaten", price: 157 },
      { ok: false, code: "price_changed", price: 157 },
      { ok: false, code: "too_fast" },
      { ok: false, code: "no_singer" },
      { ok: false, code: "unknown_code" },
      { ok: false },
    ];
    for (const answer of answers) noBadWords(signMessage(answer, null));
  });
});

describe("the small wording helpers", () => {
  it("says coin or coins correctly", () => {
    expect(coins(1)).toBe("1 coin");
    expect(coins(0)).toBe("0 coins");
    expect(coins(12)).toBe("12 coins");
  });

  it("cuts off any fraction instead of rounding", () => {
    expect(coins(12.9)).toBe("12 coins");
    expect(worthNow("Maya", 157.9)).toBe("Maya is worth 157 now.");
  });

  it("falls back to a placeholder when a name is missing or blank", () => {
    expect(nameOf("Maya")).toBe("Maya");
    expect(nameOf(null)).toBe(NO_NAME);
    expect(nameOf(undefined)).toBe(NO_NAME);
    expect(nameOf("   ")).toBe(NO_NAME);
    expect(nameOf("")).toBe(NO_NAME);
  });

  it("puts the name into the signed-to and discovered-by lines", () => {
    expect(signedTo("Ben")).toBe("Signed to Ben");
    expect(discoveredBy("Ana")).toBe("Discovered by Ana");
  });

  it("leads the outbid notice with what you made", () => {
    expect(outbidMessage("Maya", 112)).toBe("You were outbid on Maya and made 112 coins.");
    expect(outbidMessage("Maya", 1)).toBe("You were outbid on Maya and made 1 coin.");
  });

  it("never says 'undefined' or 'null' when given a missing name", () => {
    noBadWords(signedTo(nameOf(null)));
    noBadWords(discoveredBy(nameOf(undefined)));
    noBadWords(outbidMessage(nameOf(""), 5));
    noBadWords(worthNow(nameOf(null), 100));
  });
});
