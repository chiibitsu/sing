// The coin rules, in whole numbers only. No decimals anywhere: a decimal
// rounding slip turned 110 into 111 during planning.
//
// The database function sign_singer is what actually moves coins. These
// functions mirror it so the page can say what will happen before it does,
// and the tests check that the two agree.

export const STARTING_VALUE = 100;
export const JOIN_REWARD = 100;
export const PROFILE_REWARD = 150;
export const FIRST_CLIP_REWARD = 365;
export const SIGNING_COOLDOWN_SECONDS = 5;

// 25% up, rounded up to a whole coin (in favor of the singer).
export function nextValue(price: number): number {
  assertWhole(price);
  return Math.floor((price * 125 + 99) / 100);
}

// Who gets what when a singer is signed at `price`.
// `lastPaid` is what the current holder paid, or null on a first signing.
export function splitSigning(price: number, lastPaid: number | null) {
  assertWhole(price);
  if (lastPaid === null) {
    return { toPrevious: 0, toSinger: price };
  }
  assertWhole(lastPaid);
  const rise = price - lastPaid;
  const toPrevious = lastPaid + Math.floor(rise / 2);
  return { toPrevious, toSinger: price - toPrevious };
}

function assertWhole(n: number) {
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new Error(`Coins must be whole numbers, got ${n}`);
  }
}
