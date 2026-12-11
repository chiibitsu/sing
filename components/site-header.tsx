import Link from "next/link";
import { getViewer } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { OutbidNotice } from "@/components/outbid-notice";

export async function SiteHeader() {
  const { user, profile } = await getViewer();
  return (
    <header className="border-b border-black/10">
      <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
        <Link href="/" className="text-base font-bold">
          Sign my Singer
        </Link>
        <span className="flex-1" />
        {user ? (
          <>
            <span aria-label="Your coins" className="font-semibold">
              {profile?.coins ?? 0} coins
            </span>
            <Link href={`/singer/${user.id}`} className="underline">
              {profile?.stage_name ?? "My profile"}
            </Link>
            <Link href="/onboarding" className="underline">
              Get started
            </Link>
            <form action={signOut}>
              <button type="submit" className="underline">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/sign-in" className="underline">
              Sign in
            </Link>
            <Link href="/sign-up" className="btn">
              Join
            </Link>
          </>
        )}
      </nav>
      {/* News for a signed-in person: "you were outbid and made coins". */}
      {user && profile ? (
        <OutbidNotice userId={user.id} seenAt={profile.outbid_seen_at} />
      ) : null}
    </header>
  );
}
