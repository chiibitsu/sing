import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer, type Clip } from "@/lib/supabase/server";
import { ClipManager } from "@/components/clip-manager";
import { FIRST_CLIP_REWARD } from "@/lib/coins";
import { MAX_CLIP_SECONDS } from "@/lib/clips";

export const metadata = { title: "Your clip · Sign my Singer" };

// The page where a singer adds, watches and deletes their one clip.
// Only for signed-in people: everyone else is sent to sign in.
export default async function ClipPage() {
  const { supabase, user, profile } = await getViewer();
  if (!user) redirect("/sign-in");
  if (!profile) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <p className="notice-bad">We couldn&apos;t load your account. Sign out and back in.</p>
      </main>
    );
  }

  // Each singer has at most one clip.
  const { data: clip, error } = await supabase
    .from("clips")
    .select("*")
    .eq("owner", user.id)
    .maybeSingle<Clip>();
  if (error) console.error("Could not load the clip", error);

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10">
      <header>
        <h1 className="text-2xl font-bold">Your clip</h1>
        <p className="mt-1">
          {clip
            ? "This is what people see before they sign you."
            : profile.clip_paid
              ? `Post up to ${MAX_CLIP_SECONDS} seconds of you singing.`
              : `Post up to ${MAX_CLIP_SECONDS} seconds of you singing and earn ${FIRST_CLIP_REWARD} coins.`}
        </p>
      </header>

      {error ? (
        <p className="notice-bad">We couldn&apos;t check for your clip. Refresh the page to try again.</p>
      ) : (
        <ClipManager userId={user.id} clipPath={clip?.path ?? null} />
      )}

      <Link href={`/singer/${user.id}`} className="text-center underline">
        See your singer page
      </Link>
    </main>
  );
}
