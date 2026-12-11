// What the database answers after a signing, turned into plain words.
// One place for every message, so the button never has to guess.

// The answer from the database function sign_singer.
export type SignAnswer = {
  ok: boolean;
  code?: string;
  paid?: number;
  new_value?: number;
  first?: boolean;
  singer_name?: string | null;
  price?: number;
  need?: number;
};

// `fallbackName` is the name the page already shows, used when the
// database answer has none (a refusal, or a singer with no stage name).
export function signMessage(answer: SignAnswer, fallbackName?: string | null): string {
  const name = answer.singer_name?.trim() || fallbackName?.trim() || "this singer";

  if (answer.ok) {
    // No pronouns: we don't know them, so the name is said twice.
    const said = `You signed ${name} for ${answer.paid}. ${capital(name)} is worth ${answer.new_value} now.`;
    return answer.first ? `${said} You discovered ${name} first, for good.` : said;
  }

  switch (answer.code) {
    case "not_signed_in":
      return "Sign in to sign a singer.";
    case "self":
      return "That's you.";
    case "already_yours":
      return `You already hold ${name}.`;
    case "short":
      return answer.need === 1 ? "You need 1 more coin." : `You need ${answer.need} more coins.`;
    case "beaten":
      return `Someone just beat you to it. The price is now ${answer.price}.`;
    case "price_changed":
      return `The price changed before your signing landed. You were not charged. The price is now ${answer.price}.`;
    case "too_fast":
      return "Easy. One signing every 5 seconds.";
    case "no_singer":
      return "We couldn't find that singer.";
    default:
      return "Something went wrong and you were not charged. Try again.";
  }
}

function capital(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
