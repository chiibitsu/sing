// Every word the boards, the songbook intro and the outbid notice say,
// kept in one place so the copy can be changed without hunting through pages.
// Rule: never guess anyone's pronouns. Use the stage name instead.

// The songbook intro, exactly as written in the plan (section 3, UX).
export const SONGBOOK_COVER = {
  title: "Sign my Singer",
  // The line is built as: before + job + after.
  before: "If I wasn't ",
  after: ", I would make a living singing.",
};

// Jobs for the cover line, each with its own "a" or "an".
// The first one is what shows when nothing rotates.
export const COVER_JOBS = [
  "an engineer",
  "a recruiter",
  "a nurse",
  "a teacher",
  "an accountant",
  "a call center agent",
  "a founder",
] as const;

export const SONGBOOK_CARDS = [
  { number: "0001", title: "Sing", line: "Post 30 seconds of you singing." },
  {
    number: "0002",
    title: "Get signed",
    line: "When someone signs you, your value rises and you earn coins.",
  },
  {
    number: "0003",
    title: "Get fought over",
    line: "When someone outbids your scout, you both earn.",
  },
  {
    number: "0004",
    title: "Discover",
    line: "Sign a singer first, and your name stays on them for good.",
  },
] as const;

export const SONGBOOK_LAST_CARD = {
  number: "0615",
  title: "Your turn",
  line: "Join and earn coins. Then sing, or sign someone.",
  button: "Join and earn coins",
  buttonSignedIn: "Get started",
};

export const SIGNED_OUT = "You're signed out. See you at the next song.";

// Boards
export const DISCOVER_ME_FIRST = "Discover me first";
export const NO_SINGERS = "No singers yet. Be the first.";
export const NO_SCOUTS =
  "No scouts yet. Sign a singer first and your name goes here.";
export const BOARD_FAILED =
  "The board didn't load. Refresh the page to try again.";

// Someone who signed up but hasn't picked a stage name yet.
export const NO_NAME = "A scout with no stage name yet";

export function nameOf(stageName: string | null | undefined): string {
  return stageName && stageName.trim() ? stageName : NO_NAME;
}

// "1 coin", "12 coins". Whole numbers only.
export function coins(amount: number): string {
  const whole = Math.trunc(amount);
  return `${whole} ${whole === 1 ? "coin" : "coins"}`;
}

export function signedTo(name: string): string {
  return `Signed to ${name}`;
}

export function discoveredBy(name: string): string {
  return `Discovered by ${name}`;
}

export function worthNow(name: string, value: number): string {
  return `${name} is worth ${Math.trunc(value)} now.`;
}

// Outbid is an invitation, never a punishment: it leads with what you made.
export function outbidMessage(singerName: string, made: number): string {
  return `You were outbid on ${singerName} and made ${coins(made)}.`;
}
export const OUTBID_SIGN_BACK = "Sign back?";
export const OUTBID_DISMISS = "Got it";

// Singer profile
export const SINGER_NOT_FOUND_TITLE = "We couldn't find that singer.";
export const SINGER_NOT_FOUND_LINE =
  "The link may be old, or the singer may have left. The board has everyone who's here.";
export const BACK_TO_BOARD = "Back to the singers board";
