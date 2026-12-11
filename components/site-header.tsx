import Link from "next/link";
import { NavLink } from "@/components/nav-link";
import { getViewer } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";
import { OutbidNotice } from "@/components/outbid-notice";

export async function SiteHeader() {
  const { user, profile } = await getViewer();
  return (
    <header className="site-header">
      <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
        <Link href="/" className="site-brand">
          Sign my Singer
        </Link>
        {/* The leaderboard is for everyone, signed in or not. */}
        <NavLink href="/boards" className="underline">
          Leaderboard
        </NavLink>
        <span className="flex-1" />
        {user ? (
          <>
            <span aria-label="Your coins" className="font-semibold">
              {profile?.coins ?? 0} coins
            </span>
            <NavLink href={`/singer/${user.id}`} className="underline">
              {profile?.stage_name ?? "My profile"}
            </NavLink>
            <NavLink href="/onboarding" className="underline">
              Get started
            </NavLink>
            <form action={signOut}>
              <button type="submit" className="underline">
                Sign out
              </button>
            </form>
          </>
        ) : (
          <>
            <NavLink href="/sign-in" className="underline">
              Sign in
            </NavLink>
            <NavLink href="/sign-up" className="underline">
              Join
            </NavLink>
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
