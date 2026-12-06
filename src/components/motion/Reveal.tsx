import { useEffect, useRef, useState, type ElementType, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { useChapter } from "@/components/site/ChapterShell";
import { DISTANCE, DURATION, EASE_OUT } from "@/lib/motion";

/**
 * Reveal: the one entrance animation used site-wide.
 * - opacity + a small upward translate (14px)
 * - starts only when the element is inside its chapter's visible area AND the chapter is on screen
 * - plays once per visit to a chapter
 * - reduced motion: renders in its final state
 */
type RevealProps = Omit<HTMLMotionProps<"div">, "initial" | "animate" | "variants"> & {
  delay?: number;
  distance?: number;
  fade?: boolean;
  as?: "div" | "li" | "article" | "section" | "span" | "p" | "h1" | "h2" | "h3";
  children?: ReactNode;
};

export function Reveal({
  delay = 0,
  distance = DISTANCE,
  fade = false,
  as = "div",
  children,
  ...rest
}: RevealProps) {
  const reduced = useReducedMotion();
  const { active, visit, root } = useChapter();
  const ref = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [shownVisit, setShownVisit] = useState(-1);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      root,
      rootMargin: "0px 0px -6% 0px",
      threshold: 0.01,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [root]);

  useEffect(() => {
    if (active && inView && shownVisit !== visit) setShownVisit(visit);
  }, [active, inView, visit, shownVisit]);

  // Safety net: never leave content hidden if observation misbehaves.
  useEffect(() => {
    if (!active || shownVisit === visit) return;
    const t = window.setTimeout(() => setShownVisit(visit), 6000 + delay * 1000);
    return () => window.clearTimeout(t);
  }, [active, visit, shownVisit, delay]);

  const MotionTag = motion[as] as ElementType;

  if (reduced) {
    return (
      <MotionTag {...rest} ref={ref}>
        {children}
      </MotionTag>
    );
  }

  const shown = shownVisit === visit;
  const hidden = { opacity: 0, y: fade ? 0 : distance, transition: { duration: 0 } };
  const visible = {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE_OUT, delay },
  };

  return (
    <MotionTag {...rest} ref={ref} initial={hidden} animate={shown ? visible : hidden}>
      {children}
    </MotionTag>
  );
}