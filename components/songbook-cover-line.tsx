"use client";

import { useEffect, useState } from "react";
import { COVER_JOBS, SONGBOOK_COVER } from "@/lib/messages";

// The cover line, with the job changing every few seconds:
// "If I wasn't an engineer / a nurse / a founder, I would make a living singing."
// It starts on "an engineer" and stays there for anyone whose device asks
// for less motion.
export function SongbookCoverLine() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    function start() {
      window.clearInterval(timer);
      if (lessMotion.matches) {
        // Asked for less motion: go back to the fixed job and stay.
        setIndex(0);
        return;
      }
      timer = window.setInterval(() => {
        setIndex((i) => (i + 1) % COVER_JOBS.length);
      }, 2600);
    }

    start();
    // If the setting changes while the page is open, follow it.
    lessMotion.addEventListener("change", start);
    return () => {
      window.clearInterval(timer);
      lessMotion.removeEventListener("change", start);
    };
  }, []);

  return (
    <p className="songbook-cover-line">
      {SONGBOOK_COVER.before}
      {/* A small window: each new job rolls down into it from the top. */}
      <span className="cover-job-window">
        <span key={index} className="songbook-cover-job cover-job-roll">
          {COVER_JOBS[index]}
        </span>
      </span>
      {SONGBOOK_COVER.after}
    </p>
  );
}
