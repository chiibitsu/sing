"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/auth/actions";

export function AuthForm({
  action,
  submitLabel,
  passwordHint,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  submitLabel: string;
  passwordHint?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Email</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={passwordHint ? "new-password" : "current-password"}
          className="field"
        />
        {passwordHint ? <span className="text-xs opacity-70">{passwordHint}</span> : null}
      </label>
      <button type="submit" disabled={pending} className="btn">
        {pending ? "One moment…" : submitLabel}
      </button>
      {state ? (
        <p role="status" className={state.ok ? "notice-ok" : "notice-bad"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
