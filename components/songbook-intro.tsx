import Link from "next/link";
import { SongbookCoverLine } from "@/components/songbook-cover-line";
import {
  SONGBOOK_CARDS,
  SONGBOOK_COVER,
  SONGBOOK_LAST_CARD,
} from "@/lib/messages";

// The songbook intro: a cover and five numbered cards, like the pages of a
// videoke songbook. Plain text on purpose, so it can be restyled later.
// The last card holds the one button on this part of the page.
export function SongbookIntro({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <section className="songbook" aria-label="How Sign my Singer works">
      <div className="songbook-cover">
        {/* Decoration only: the small print on a cassette label. */}
        <p className="tape-meta" aria-hidden="true">
          <span>Side A</span>
          <span>30 sec</span>
        </p>
        <h1 className="songbook-cover-title">{SONGBOOK_COVER.title}</h1>
        <SongbookCoverLine />
        {/* Decoration only: the tape window with two reels. */}
        <div className="tape-window" aria-hidden="true">
          <span className="tape-reel" />
          <span className="tape-reel" />
        </div>
      </div>
      <ol className="songbook-cards">
        {SONGBOOK_CARDS.map((card) => (
          <li key={card.number} className="songbook-card">
            <span className="songbook-number">{card.number}</span>
            <h2 className="songbook-title">{card.title}</h2>
            <p className="songbook-line">{card.line}</p>
          </li>
        ))}
        <li className="songbook-card songbook-card-last">
          <span className="songbook-number">{SONGBOOK_LAST_CARD.number}</span>
          <h2 className="songbook-title">{SONGBOOK_LAST_CARD.title}</h2>
          <p className="songbook-line">{SONGBOOK_LAST_CARD.line}</p>
          {/* Signed-in visitors already joined, so they go to the next step. */}
          <Link href={isSignedIn ? "/onboarding" : "/sign-up"} className="btn">
            {isSignedIn
              ? SONGBOOK_LAST_CARD.buttonSignedIn
              : SONGBOOK_LAST_CARD.button}
          </Link>
        </li>
      </ol>
    </section>
  );
}
