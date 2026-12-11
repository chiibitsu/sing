"use client";

// The sign button on a singer's page and on the board.
// It only ever says "sign this singer at the price I can see".
// The server decides the rest and answers in plain words.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { signSinger, type SignResult } from "@/app/actions/sign";

export type SignButtonProps = {
  singerId: string;
  singerName: string;
  price: number;
  isSignedIn: boolean;
  isSelf: boolean;
  isHolder: boolean;
  isUnsigned: boolean;
};

export function SignButton({
  singerId,
  singerName,
  price,
  isSignedIn,
  isSelf,
  isHolder,
  isUnsigned,
}: SignButtonProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // The last answer, kept with the page price it was given for. Once the
  // page itself shows a newer price, the price in the answer is dropped.
  const [last, setLast] = useState<{ forPrice: number; result: SignResult } | null>(null);

  const result = last?.result ?? null;
  const fresh = last !== null && last.forPrice === price;
  const justSigned = fresh && result?.ok === true;
  // If the server said the price moved, offer the signing at that price.
  const movedPrice = fresh && !result?.ok && result?.price ? result.price : null;
  const askPrice = movedPrice ?? price;

  if (isSelf) {
    return <p className="text-sm font-semibold">That&apos;s you.</p>;
  }

  const label =
    isUnsigned && movedPrice === null
      ? `Discover me first · ${askPrice} coins`
      : `Sign for ${askPrice} coins`;

  if (!isSignedIn) {
    // Visitors can see the price; signing starts with an account.
    return (
      <Link href="/sign-up" className="btn">
        {label}
      </Link>
    );
  }

  function sign() {
    startTransition(async () => {
      let answer: SignResult;
      try {
        answer = await signSinger(singerId, askPrice);
      } catch {
        answer = { ok: false, message: "Something went wrong and you were not charged. Try again." };
      }
      setLast({ forPrice: price, result: answer });
      // Fetch the page again so the value ticks up in front of the user.
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-start gap-2">
      {isHolder || justSigned ? (
        <p className="text-sm font-semibold">Signed to you.</p>
      ) : (
        <button type="button" className="btn" onClick={sign} disabled={pending} aria-busy={pending}>
          {pending ? `Signing ${singerName}…` : label}
        </button>
      )}
      {result && !pending ? (
        <p role="status" className={result.ok ? "notice-ok" : "notice-bad"}>
          {result.message}
        </p>
      ) : null}
    </div>
  );
}
