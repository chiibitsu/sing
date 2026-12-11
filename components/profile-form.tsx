"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { saveProfile } from "@/app/auth/actions";
import { CoinCounter } from "@/components/coin-counter";
import styles from "./onboarding.module.css";

// The last profile question: the optional "book me" line.
// The stage name and the place were typed on the two pages before and ride
// along here as hidden fields, so this one button saves all three.
// After saving, the same page shows the coins growing.
export function ProfileForm({
  stageName,
  location,
  bookMe,
  coins,
  firstTime,
  nextHref,
  fixHref,
}: {
  stageName: string;
  location: string;
  bookMe: string;
  coins: number;
  firstTime: boolean;
  nextHref: string;
  fixHref: string;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, null);
  // We hold the typed text ourselves, so a refusal never wipes it.
  const [line, setLine] = useState(bookMe);
  // The balance from before saving, remembered so the count-up has a start.
  const [coinsBefore] = useState(coins);

  // Saved: say so, show the coins grow, and offer the way on.
  if (state?.ok) {
    const reward = state.reward ?? 0;
    return (
      <div className={styles.panel}>
        <p role="status" className="notice-ok">
          {state.message}
        </p>
        <CoinCounter from={coinsBefore} to={coinsBefore + reward} />
        <Link href={nextHref} className="btn">
          Next
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className={styles.panel}>
      <input type="hidden" name="stage_name" value={stageName} />
      <input type="hidden" name="location" value={location} />
      <label className={styles.question}>
        <span className={styles.count}>3 of 3</span>
        <span className={styles.questionLabel}>Book me (optional)</span>
        <input
          name="book_me"
          maxLength={140}
          value={line}
          onChange={(event) => setLine(event.target.value)}
          placeholder="Weddings, birthdays, videoke nights…"
          aria-describedby="book-me-hint"
          className="field"
        />
        <span id="book-me-hint" className={styles.hint}>
          Add a link or contact so people can book you.
        </span>
      </label>
      <button type="submit" disabled={pending} className="btn">
        {pending ? "Saving…" : firstTime ? "Save and earn 150 coins" : "Save profile"}
      </button>
      {state ? (
        <p role="status" className="notice-bad">
          {state.message}{" "}
          <Link href={fixHref} className="underline">
            Change your stage name or place
          </Link>
        </p>
      ) : null}
    </form>
  );
}
