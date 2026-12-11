// A purely decorative layer: musical notes and little instruments that slowly
// fade in and out behind the page. It sits behind everything, can't be clicked,
// and screen readers skip it. All the movement is CSS (see globals.css).

// Each glyph has a fixed spot written here (no random numbers, so the server
// and the browser always draw the same thing). Spots stay in the side margins,
// away from the centre column. Delay and duration (8 to 16 seconds) differ so
// they never fade in step. The first 4 are the only ones shown on phones.
const GLYPHS = [
  { g: "♪", left: 4, top: 14, size: 40, delay: 0, dur: 11 },
  { g: "🎸", left: 93, top: 22, size: 44, delay: 3, dur: 14 },
  { g: "♫", left: 7, top: 62, size: 46, delay: 6, dur: 9 },
  { g: "🎤", left: 91, top: 70, size: 40, delay: 1, dur: 13 },
  { g: "🎹", left: 5, top: 38, size: 42, delay: 4, dur: 15 },
  { g: "♬", left: 95, top: 46, size: 38, delay: 7, dur: 10 },
  { g: "🥁", left: 10, top: 84, size: 40, delay: 2, dur: 16 },
  { g: "♩", left: 89, top: 8, size: 44, delay: 5, dur: 12 },
  { g: "🎺", left: 3, top: 76, size: 38, delay: 9, dur: 8 },
  { g: "♪", left: 94, top: 88, size: 40, delay: 8, dur: 14 },
  { g: "🎻", left: 11, top: 6, size: 40, delay: 10, dur: 13 },
  { g: "♫", left: 88, top: 56, size: 36, delay: 12, dur: 11 },
] as const;

export function FloatingNotes() {
  return (
    <div aria-hidden="true" className="floating-notes">
      {GLYPHS.map((n, i) => (
        <span
          key={i}
          className="floating-note"
          style={{
            left: `${n.left}%`,
            top: `${n.top}%`,
            fontSize: `${n.size}px`,
            animationDelay: `${n.delay}s`,
            animationDuration: `${n.dur}s`,
          }}
        >
          {n.g}
        </span>
      ))}
    </div>
  );
}
