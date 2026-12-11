"use client";

import { useEffect, useState } from "react";
import styles from "./onboarding.module.css";

// Shows a coin balance growing from the old number to the new one, in whole
// coins, over about a second, with a short "+150" beside it.
// If the device asks for less motion, the final number shows at once.
export function CoinCounter({ from, to }: { from: number; to: number }) {
  // Coins are whole numbers everywhere, so make sure of it here too.
  const start = Math.round(from);
  const end = Math.round(to);
  const gain = end - start;

  const [shown, setShown] = useState(start);
  const [done, setDone] = useState(gain === 0);

  useEffect(() => {
    if (start === end) return;
    const lessMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      // How far along we are, from 0 to 1. With less motion: straight to 1.
      const t = lessMotion ? 1 : Math.min(1, (now - began) / 1000);
      // Fast at first, slowing down at the end.
      const eased = 1 - (1 - t) ** 3;
      setShown(Math.round(start + (end - start) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
      else setDone(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, end]);

  return (
    <div className={styles.coins}>
      {/* The moving number is for the eyes only. */}
      <p className={styles.coinRow} aria-hidden="true">
        <span className={styles.coinDot} />
        <span className={styles.coinNumber}>{shown}</span>
        <span className={styles.coinWord}>coins</span>
        {gain > 0 ? <span className={styles.coinGain}>+{gain}</span> : null}
      </p>
      {/* Screen readers hear only the final balance, once it has landed. */}
      <p className="sr-only" aria-live="polite">
        {done ? `You have ${end} coins.` : ""}
      </p>
    </div>
  );
}
