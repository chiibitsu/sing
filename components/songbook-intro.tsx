import Link from "next/link";
import { SongbookCoverLine } from "@/components/songbook-cover-line";
import { SongbookCarousel } from "@/components/songbook-carousel";
import styles from "@/components/songbook-carousel.module.css";
import {
  SONGBOOK_CARDS,
  SONGBOOK_COVER,
  SONGBOOK_HOOK,
  SONGBOOK_LAST_CARD,
  SONGBOOK_WHY,
} from "@/lib/messages";

// The songbook intro, shown to signed-out visitors as a carousel:
// one card at a time, like turning the pages of a videoke songbook.
// Order: cover, hook, why, 0001 to 0004, then 0615 with the one button.
// Each direct child below is one slide.
export function SongbookIntro({ signedIn = false }: { signedIn?: boolean }) {
  return (
    <SongbookCarousel label="How Sign my Singer works">
      {/* Slide 1: the cover. */}
      <div className={`songbook-cover ${styles.card}`}>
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

      {/* Slide 2: the hook. */}
      <div className={`songbook-card ${styles.card}`}>
        <p className={`songbook-title ${styles.hook}`}>{SONGBOOK_HOOK}</p>
      </div>

      {/* Slide 3: why this exists, in the owner's words, signed by her. */}
      <div className={`songbook-card ${styles.card}`}>
        <p className="songbook-line">{SONGBOOK_WHY.line}</p>
        {/* Her photo sits beside her signed name, like a letter. */}
        <div className={styles.signedRow}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/chii.jpg" alt="Chii" width={72} height={72} className={styles.photo} />
          <p className={styles.signed}>
            {SONGBOOK_WHY.signedBy}{" "}
            <span aria-hidden="true" className={styles.heart}>
              ♥
            </span>
          </p>
        </div>
      </div>

      {/* Slides 4 to 7: the four numbered cards. */}
      {SONGBOOK_CARDS.map((card) => (
        <div key={card.number} className={`songbook-card ${styles.card}`}>
          <span className="songbook-number">{card.number}</span>
          <h2 className="songbook-title">{card.title}</h2>
          <p className="songbook-line">{card.line}</p>
        </div>
      ))}

      {/* Last slide: the one button. It leads to sign-up, or to the boards for
          someone who is already signed in. */}
      <div className={`songbook-card songbook-card-last ${styles.card}`}>
        <span className="songbook-number">{SONGBOOK_LAST_CARD.number}</span>
        <h2 className="songbook-title">{SONGBOOK_LAST_CARD.title}</h2>
        <p className="songbook-line">{SONGBOOK_LAST_CARD.line}</p>
        <Link href={signedIn ? "/boards" : "/sign-up"} className="btn">
          {SONGBOOK_LAST_CARD.button}
        </Link>
      </div>
    </SongbookCarousel>
  );
}
