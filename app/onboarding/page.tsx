import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/profile-form";
import { FIRST_CLIP_REWARD, JOIN_REWARD, PROFILE_REWARD } from "@/lib/coins";

export const metadata = { title: "Get started · Sign my Singer" };

export default async function OnboardingPage() {
  const { user, profile } = await getViewer();
  if (!user) redirect("/sign-in");
  if (!profile) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <p className="notice-bad">We couldn&apos;t load your account. Sign out and back in.</p>
      </main>
    );
  }

  const stepsDone = 1 + (profile.profile_paid ? 1 : 0) + (profile.clip_paid ? 1 : 0);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-8 px-4 py-10">
      <header>
        <p className="text-sm font-medium opacity-70">{stepsDone} of 3 done</p>
        <h1 className="text-2xl font-bold">Get started</h1>
        <p className="mt-1">You have {profile.coins} coins.</p>
      </header>

      <section className="card">
        <h2 className="font-semibold">1. Join ✓</h2>
        <p className="text-sm">You earned {JOIN_REWARD} coins for joining.</p>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">
          2. Your profile {profile.profile_paid ? "✓" : `· earn ${PROFILE_REWARD} coins`}
        </h2>
        <ProfileForm
          stageName={profile.stage_name ?? ""}
          location={profile.location ?? ""}
          bookMe={profile.book_me ?? ""}
          firstTime={!profile.profile_paid}
        />
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-semibold">
          3. Your first clip {profile.clip_paid ? "✓" : `· earn ${FIRST_CLIP_REWARD} coins`}
        </h2>
        <p className="text-sm">Post 30 seconds of you singing.</p>
        <Link href="/clip" className="btn text-center">
          {profile.clip_paid ? "Manage your clip" : "Add your clip"}
        </Link>
      </section>

      <Link href="/" className="text-center underline">
        Or go sign someone
      </Link>
    </main>
  );
}
