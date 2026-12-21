import type { Metadata } from "next";
import Link from "next/link";
import { getViewer, type Clip, type Profile } from "@/lib/supabase/server";
import { ClipPlayer } from "@/components/clip-player";
import { ShareButton } from "@/components/share-button";
import { SignButton } from "@/components/sign-button";
import {
  BACK_TO_BOARD,
  DISCOVER_ME_FIRST,
  SINGER_NOT_FOUND_LINE,
  SINGER_NOT_FOUND_TITLE,
  discoveredBy,
  nameOf,
  signedTo,
} from "@/lib/messages";
import { profilePath, shareLine, shareTitle } from "@/lib/share";

// What we show about other people here. Their coin balance is left out.
type PublicProfile = Pick<
  Profile,
  "id" | "stage_name" | "location" | "book_me" | "value" | "held_by" | "discovered_by"
>;
type ListedSinger = Pick<Profile, "id" | "stage_name" | "value">;

const PUBLIC_FIELDS = "id, stage_name, location, book_me, value, held_by, discovered_by";

// Ids are long codes in a fixed shape. Anything else can't be a singer, so
// we skip asking the database and show the friendly not-found.
const ID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// What a shared link to this page shows in a chat or a post: the singer's
// name as the heading, and one line about them. The picture is made next
// door, in opengraph-image.tsx.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!ID_SHAPE.test(id)) return {};
  const { supabase } = await getViewer();
  const { data: singer } = await supabase
    .from("profiles")
    .select("id, stage_name, location, value")
    .eq("id", id)
    .maybeSingle<Pick<Profile, "id" | "stage_name" | "location" | "value">>();
  if (!singer) return {};
  const title = shareTitle(singer.stage_name);
  const description = shareLine({
    stageName: singer.stage_name,
    location: singer.location,
    value: singer.value,
  });
  return {
    title,
    description,
    openGraph: { title, description, url: profilePath(singer.id), type: "profile" },
    twitter: { card: "summary_large_image", title, description },
  };
}

// A singer's page. Anyone can see it, signed in or not.
export default async function SingerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getViewer();

  const { data: singer } = ID_SHAPE.test(id)
    ? await supabase
        .from("profiles")
        .select(PUBLIC_FIELDS)
        .eq("id", id)
        .maybeSingle<PublicProfile>()
    : { data: null };

  if (!singer) {
    return (
      <main className="singer-page">
        <h1 className="singer-name">{SINGER_NOT_FOUND_TITLE}</h1>
        <p>{SINGER_NOT_FOUND_LINE}</p>
        <Link href="/boards" className="btn self-start">
          {BACK_TO_BOARD}
        </Link>
      </main>
    );
  }

  // Everything else about this singer, asked for at the same time:
  // the clip, the names of their discoverer and holder, the singers they
  // hold (roster), and the singers they discovered.
  const relatedIds = [singer.discovered_by, singer.held_by].filter(
    (x): x is string => Boolean(x),
  );
  const [clipResult, relatedResult, rosterResult, discoveriesResult] = await Promise.all([
    supabase.from("clips").select("*").eq("owner", singer.id).maybeSingle<Clip>(),
    relatedIds.length
      ? supabase.from("profiles").select("id, stage_name, value").in("id", relatedIds).returns<ListedSinger[]>()
      : Promise.resolve({ data: [] as ListedSinger[] }),
    supabase
      .from("profiles")
      .select("id, stage_name, value")
      .eq("held_by", singer.id)
      .order("value", { ascending: false })
      .returns<ListedSinger[]>(),
    supabase
      .from("profiles")
      .select("id, stage_name, value")
      .eq("discovered_by", singer.id)
      .order("value", { ascending: false })
      .returns<ListedSinger[]>(),
  ]);
  const clip = clipResult.data;
  const related = new Map((relatedResult.data ?? []).map((p) => [p.id, p]));
  const roster = rosterResult.data ?? [];
  const discoveries = discoveriesResult.data ?? [];

  const name = nameOf(singer.stage_name);
  const isSelf = user?.id === singer.id;
  const isHolder = Boolean(user) && singer.held_by === user?.id;
  // Never signed by anyone yet: the first signing makes you their discoverer.
  const isUnsigned = singer.discovered_by === null && singer.held_by === null;
  const discoverer = singer.discovered_by ? related.get(singer.discovered_by) : null;
  const holder = singer.held_by ? related.get(singer.held_by) : null;

  return (
    <main className="singer-page">
      <header className="singer-facts">
        <h1 className="singer-name">{name}</h1>
        {singer.location ? <p className="singer-location">{singer.location}</p> : null}
        {singer.book_me ? <p className="singer-book-me">Book me: {singer.book_me}</p> : null}
      </header>

      <ClipPlayer path={clip?.path ?? null} />

      <section className="singer-facts" aria-label="Value and signing">
        <p>
          Value <span className="singer-value">{singer.value}</span>
        </p>
        {/* "Discovered by" never changes once it is set. */}
        <p className="singer-discovered">
          {singer.discovered_by ? (
            <Link href={`/singer/${singer.discovered_by}`} className="underline">
              {discoveredBy(nameOf(discoverer?.stage_name))}
            </Link>
          ) : (
            DISCOVER_ME_FIRST
          )}
        </p>
        {singer.held_by ? (
          <p className="singer-signed-to">
            <Link href={`/singer/${singer.held_by}`} className="underline">
              {signedTo(isHolder ? "you" : nameOf(holder?.stage_name))}
            </Link>
          </p>
        ) : null}
      </section>

      {/* The one button on this page. The signing lane owns what it does. */}
      <SignButton
        singerId={singer.id}
        singerName={name}
        price={singer.value}
        isSignedIn={Boolean(user)}
        isSelf={isSelf}
        isHolder={isHolder}
        isUnsigned={isUnsigned}
      />

      {/* Anyone can pass this page on. The singer's own button says "my". */}
      <ShareButton
        singerId={singer.id}
        title={shareTitle(singer.stage_name)}
        line={shareLine({
          stageName: singer.stage_name,
          location: singer.location,
          value: singer.value,
        })}
        isSelf={isSelf}
      />

      {/* Flex without bragging: the roster and discoveries speak for themselves. */}
      <SingerList
        title={isSelf ? "Your roster" : `${name}'s roster`}
        empty={
          isSelf
            ? "Nobody is signed to you yet. Pick a singer from the board."
            : "Nobody signed yet."
        }
        singers={roster}
      />
      <SingerList
        title={isSelf ? "You discovered" : `Discovered by ${name}`}
        empty={isSelf ? "Sign a singer first and they show up here for good." : "No discoveries yet."}
        singers={discoveries}
      />

      {isSelf ? (
        <nav className="flex flex-wrap gap-4" aria-label="Your profile">
          <Link href="/onboarding" className="underline">
            Edit my profile
          </Link>
          <Link href="/clip" className="underline">
            {clip ? "Change my clip" : "Add my clip"}
          </Link>
        </nav>
      ) : null}
    </main>
  );
}

// A short list of singers with their value, each linking to their page.
function SingerList({
  title,
  empty,
  singers,
}: {
  title: string;
  empty: string;
  singers: ListedSinger[];
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="singer-section-title">{title}</h2>
      {singers.length === 0 ? (
        <p className="text-sm opacity-70">{empty}</p>
      ) : (
        <ul className="board">
          {singers.map((s) => (
            <li key={s.id}>
              <Link href={`/singer/${s.id}`} className="board-row">
                <span className="board-who">
                  <span className="board-name">{nameOf(s.stage_name)}</span>
                </span>
                <span className="board-value" aria-label={`Value ${s.value}`}>
                  {s.value}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
