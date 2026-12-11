import { describe, expect, it } from "vitest";
import { nextValue, splitSigning } from "@/lib/coins";

describe("the rise: 25%, rounded up to a whole coin", () => {
  it("matches the worked example in the plan", () => {
    expect(nextValue(100)).toBe(125);
    expect(nextValue(125)).toBe(157); // 156.25 rounds up
  });

  it("does not repeat the planning bug where 110 became 111", () => {
    // 88 * 1.25 is exactly 110. Decimal maths once made it 111.
    expect(nextValue(88)).toBe(110);
    expect(nextValue(4)).toBe(5);
    expect(nextValue(8)).toBe(10);
  });

  it("refuses anything that is not a whole number", () => {
    expect(() => nextValue(156.25)).toThrow();
    expect(() => splitSigning(125.5, 100)).toThrow();
  });
});

describe("who gets what in a signing", () => {
  it("a first signing pays the singer the whole fee", () => {
    expect(splitSigning(100, null)).toEqual({ toPrevious: 0, toSinger: 100 });
  });

  it("an outbid signer gets back what they paid plus half the rise; the odd coin goes to the singer", () => {
    // Ben signs Maya for 125. Ana paid 100. The rise is 25.
    expect(splitSigning(125, 100)).toEqual({ toPrevious: 112, toSinger: 13 });
  });

  it("no coins are made or lost, over a long bidding war", () => {
    let price = 100;
    let lastPaid: number | null = null;
    for (let i = 0; i < 60; i++) {
      const { toPrevious, toSinger } = splitSigning(price, lastPaid);
      expect(toPrevious + toSinger).toBe(price);
      expect(toPrevious).toBeGreaterThanOrEqual(lastPaid ?? 0);
      expect(toSinger).toBeGreaterThan(0);
      lastPaid = price;
      price = nextValue(price);
      if (price > Number.MAX_SAFE_INTEGER / 200) break;
    }
  });
});
