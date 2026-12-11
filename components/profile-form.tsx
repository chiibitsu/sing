"use client";

import { useActionState } from "react";
import { saveProfile } from "@/app/auth/actions";

export function ProfileForm({
  stageName,
  location,
  bookMe,
  firstTime,
}: {
  stageName: string;
  location: string;
  bookMe: string;
  firstTime: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, null);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Stage name</span>
        <input name="stage_name" required maxLength={40} defaultValue={stageName} className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Where are you from?</span>
        <input name="location" required maxLength={60} defaultValue={location} placeholder="City" className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Book me (optional)</span>
        <input
          name="book_me"
          maxLength={140}
          defaultValue={bookMe}
          placeholder="Weddings, birthdays, videoke nights…"
          className="field"
        />
      </label>
      <button type="submit" disabled={pending} className="btn">
        {pending ? "Saving…" : firstTime ? "Save and earn 150 coins" : "Save profile"}
      </button>
      {state ? (
        <p role="status" className={state.ok ? "notice-ok" : "notice-bad"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
