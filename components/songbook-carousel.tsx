"use client";

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import styles from "./songbook-carousel.module.css";

// How long each card stays before the carousel moves on by itself.
const AUTO_MS = 5000;

// The carousel: shows one card at a time.
// - Swipe with a finger (the browser does this itself, with scroll-snap).
// - Or use the previous / next buttons, the dots, or the left / right arrow keys.
// - It also moves by itself every 5 seconds, but:
//   it never moves by itself if the device asks for less motion,
//   it waits while the pointer is over it, while it has keyboard focus, or
//   while a finger is on it, and it stops for good once the visitor has
//   used it in any way.
export function SongbookCarousel({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  // Plain notes the timer checks; changing them does not redraw the page.
  const paused = useRef(false);
  const stopped = useRef(false);

  // Which card is showing right now, worked out from how far it has scrolled.
  const indexNow = useCallback(() => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return 0;
    return Math.round(track.scrollLeft / track.clientWidth);
  }, []);

  // Slide to a card. Glides smoothly unless the device asks for less motion.
  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      const target = Math.max(0, Math.min(count - 1, index));
      const lessMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      track.scrollTo({
        left: target * track.clientWidth,
        behavior: lessMotion ? "auto" : "smooth",
      });
    },
    [count],
  );

  // The visitor did something: stop moving by itself from now on.
  const stopAuto = useCallback(() => {
    stopped.current = true;
  }, []);

  // Moving by itself.
  useEffect(() => {
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (lessMotion.matches || paused.current || stopped.current) return;
      // After the last card, go back to the cover.
      goTo((indexNow() + 1) % count);
    }, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [count, goTo, indexNow]);

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stopAuto();
      goTo(indexNow() - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stopAuto();
      goTo(indexNow() + 1);
    }
  }

  return (
    <section
      className={`songbook ${styles.carousel}`}
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKeyDown}
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onTouchStart={() => {
        paused.current = true;
        stopAuto();
      }}
      onPointerDown={stopAuto}
      onWheel={stopAuto}
    >
      {/* The row of cards. Only one fits in view; the rest wait to the side. */}
      <div
        ref={trackRef}
        className={styles.track}
        tabIndex={0}
        aria-label={`${label}: card ${current + 1} of ${count}. Use the left and right arrow keys.`}
        onScroll={() => setCurrent(indexNow())}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            className={styles.slide}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
          >
            {slide}
          </div>
        ))}
      </div>

      {/* Previous, the dots, and next. */}
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Previous card"
          disabled={current === 0}
          onClick={() => {
            stopAuto();
            goTo(current - 1);
          }}
        >
          <span aria-hidden="true">←</span>
        </button>
        <div className={styles.dots}>
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`${styles.dot} ${i === current ? styles.dotCurrent : ""}`}
              aria-label={`Go to card ${i + 1} of ${count}`}
              aria-current={i === current ? "true" : undefined}
              onClick={() => {
                stopAuto();
                goTo(i);
              }}
            />
          ))}
        </div>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Next card"
          disabled={current === count - 1}
          onClick={() => {
            stopAuto();
            goTo(current + 1);
          }}
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
