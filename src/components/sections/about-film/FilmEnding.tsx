import { useRef, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import { useChapter } from "@/components/site/ChapterShell";

// Five tiny motes; CSS hides two on phones. Positions are fixed so nothing shifts layout.
const MOTES = [
  { x: "38%", dx: "-10px", delay: "0s", dur: "8s" },
  { x: "50%", dx: "6px", delay: "2.4s", dur: "9.5s" },
  { x: "62%", dx: "12px", delay: "4.8s", dur: "8.5s" },
  { x: "44%", dx: "-4px", delay: "6.2s", dur: "10s" },
  { x: "57%", dx: "-12px", delay: "1.2s", dur: "9s" },
];

/**
 * The closing beat. It sits in normal flow right after the pinned About stage, so it scrolls in
 * naturally once the film has finished. Its animations run only while it is on screen and the
 * About chapter is the active one.
 */
export function FilmEnding({ still }: { still: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { active } = useChapter();
  const inView = useInView(ref, { amount: 0.35 });
  const live = active && inView && !still;

  return (
    <div
      ref={ref}
      className={`about-ending ${still ? "about-ending--still" : ""}`}
      data-visible={inView || still}
      data-live={live}
    >
      <p className="about-ending__text">But that&apos;s only part of the story...</p>
      <div aria-hidden className="about-ending__guide">
        <svg
          className="about-ending__arrow"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 4v14M6 12l6 6 6-6" />
        </svg>
        {MOTES.map((mote, index) => (
          <span
            key={index}
            className="about-ending__mote"
            style={
              {
                "--x": mote.x,
                "--dx": mote.dx,
                "--delay": mote.delay,
                "--dur": mote.dur,
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}