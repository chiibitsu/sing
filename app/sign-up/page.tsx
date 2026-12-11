import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { signUp } from "@/app/auth/actions";

export const metadata = { title: "Join · Sign my Singer" };

export default function SignUpPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-bold">Join and earn 100 coins</h1>
      <AuthForm action={signUp} submitLabel="Join" passwordHint="At least 8 characters." />
      <p className="text-sm">
        Already joined? <Link href="/sign-in" className="underline">Sign in</Link>
      </p>
    </main>
  );
}
