import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { signIn } from "@/app/auth/actions";

export const metadata = { title: "Sign in · Sign my Singer" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ confirmed?: string; link?: string }>;
}) {
  const { confirmed, link } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-bold">Sign in</h1>
      {confirmed ? (
        <p role="status" className="notice-ok">
          Your email is confirmed. Sign in to continue.
        </p>
      ) : null}
      {link === "expired" ? (
        <p role="status" className="notice-bad">
          That link has expired or was already used. Try signing in, or ask for a new link with
          &quot;Forgot your password?&quot; below.
        </p>
      ) : null}
      <AuthForm action={signIn} submitLabel="Sign in" />
      <p className="text-sm">
        <Link href="/forgot-password" className="underline">
          Forgot your password?
        </Link>
      </p>
      <p className="text-sm">
        New here? <Link href="/sign-up" className="underline">Join</Link>
      </p>
    </main>
  );
}
