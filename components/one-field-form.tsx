"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/auth/actions";

// A form with one field and one button, used by the two password pages.
// It always says what happened underneath.
export function OneFieldForm({
  action,
  name,
  type,
  label,
  hint,
  submitLabel,
  autoComplete,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  name: string;
  type: "email" | "password";
  label: string;
  hint?: string;
  submitLabel: string;
  autoComplete: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">{label}</span>
        <input
          name={name}
          type={type}
          required
          minLength={type === "password" ? 8 : undefined}
          autoComplete={autoComplete}
          className="field"
        />
        {hint ? <span className="text-xs opacity-70">{hint}</span> : null}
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
