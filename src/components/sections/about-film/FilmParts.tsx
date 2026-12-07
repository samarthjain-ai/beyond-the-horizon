import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { motion, useTransform, type MotionValue } from "framer-motion";

type Range = [number, number];
type Film = { progress: MotionValue<number>; still: boolean; compact?: boolean };

/** A line of text that rises out of an overflow-hidden mask. Reverses with the timeline. */
export function MaskLine({
  progress,
  still,
  compact = false,
  enter,
  children,
  className = "",
}: Film & { enter: Range; children: ReactNode; className?: string }) {
  const y = useTransform(progress, enter, ["108%", "0%"]);
  const clipPath = useTransform(progress, enter, ["inset(0 100% 0 0)", "inset(0 0% 0 0)"]);
  const opacity = useTransform(progress, enter, [0.2, 1]);
  // Phones: rise + fade only (the clip-path wipe repaints text every frame).
  return (
    <span className={`film-mask ${className}`}>
      <motion.span
        className="film-mask__inner"
        style={still ? undefined : compact ? { y, opacity } : { y, clipPath, opacity }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * One shot in the right-hand column. All shots share the same space; each is
 * scaled down if needed so it always fits and never needs its own scrollbar.
 */
export function Shot({
  progress,
  still,
  compact = false,
  enter,
  exit,
  children,
  className = "",
}: Film & {
  enter: number;
  exit?: Range;
  children: ReactNode;
  className?: string;
}) {
  const out: Range = exit ?? [2, 3];
  const opacity = useTransform(progress, [enter - 0.012, enter, out[0], out[1]], [0, 1, 1, 0]);
  const y = useTransform(progress, out, [0, compact ? -18 : -36]);
  // The scroll-driven blur filter was removed: it re-rasterised a whole text block every frame.
  const clipPath = useTransform(progress, out, [
    "inset(0% -10% -10% -10%)",
    "inset(100% -10% -10% -10%)",
  ]);
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);

  useLayoutEffect(() => {
    const box = outer.current;
    const content = inner.current;
    if (still || !box || !content) {
      setFit(1);
      return;
    }
    const measure = () => {
      const needed = content.offsetHeight;
      const next = needed > box.clientHeight && needed > 0 ? box.clientHeight / needed : 1;
      // Ignore sub-pixel jitter so ResizeObserver never causes needless re-renders.
      setFit((previous) => (Math.abs(previous - next) < 0.005 ? previous : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [still]);

  return (
    <motion.div
      ref={outer}
      className={`film-shot ${className}`}
      style={still ? undefined : compact ? { opacity, y } : { opacity, y, clipPath }}
    >
      <div ref={inner} className="film-shot__inner" style={{ scale: String(fit) }}>
        {children}
      </div>
    </motion.div>
  );
}

export function DepthCard({
  progress,
  still,
  compact = false,
  start,
  label,
  value,
}: Film & { start: number; label: string; value: string }) {
  const range: Range = [start, start + 0.065];
  const rotateY = useTransform(progress, range, [-48, 0]);
  const rotateX = useTransform(progress, range, [18, 0]);
  const scale = useTransform(progress, range, [0.74, 1]);
  const x = useTransform(progress, range, [compact ? 24 : 70, 0]);
  const opacity = useTransform(progress, [start, start + 0.035], [0, 1]);
  const clipPath = useTransform(progress, range, [
    "inset(0 100% 0 0 round 18px)",
    "inset(0 0% 0 0 round 18px)",
  ]);
  // Phones: slide + fade only, no 3D rotation or clip-path.
  return (
    <motion.div
      className="film-card"
      style={
        still
          ? undefined
          : compact
            ? { x, opacity }
            : { rotateX, rotateY, scale, x, opacity, clipPath }
      }
    >
      <div className="film-card__label">{label}</div>
      <div className="film-card__value">{value}</div>
    </motion.div>
  );
}

export function SkillPill({
  progress,
  still,
  compact = false,
  start,
  children,
}: Film & { start: number; children: ReactNode }) {
  const range: Range = [start, start + 0.04];
  const y = useTransform(progress, range, [compact ? 14 : 34, 0]);
  const rotateX = useTransform(progress, range, [-75, 0]);
  const scale = useTransform(progress, range, [0.6, 1]);
  const opacity = useTransform(progress, range, [0, 1]);
  return (
    <motion.li
      className="film-pill-slot"
      style={still ? undefined : compact ? { y, opacity } : { y, rotateX, scale, opacity }}
    >
      <span className="film-pill">{children}</span>
    </motion.li>
  );
}