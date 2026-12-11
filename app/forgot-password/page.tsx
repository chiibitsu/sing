import Link from "next/link";
import { OneFieldForm } from "@/components/one-field-form";
import { requestPasswordReset } from "@/app/auth/actions";

export const metadata = { title: "Forgot password · Sign my Singer" };

// Forgot password, step 1: ask for the email and send a link.
export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-bold">Forgot your password?</h1>
      <p className="text-sm">Enter your email and we&apos;ll send you a link to set a new one.</p>
      <OneFieldForm
        action={requestPasswordReset}
        name="email"
        type="email"
        label="Email"
        submitLabel="Send me a link"
        autoComplete="email"
      />
      <p className="text-sm">
        Remembered it?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
