"use client";

import { useFormStatus } from "react-dom";

// The Sign out button. It answers the click at once ("Signing out…"), so
// nobody wonders whether it landed.
export function SignOutButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="underline" aria-busy={pending}>
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
