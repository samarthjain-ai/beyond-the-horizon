import { useEffect, useState, type RefObject } from "react";
import {
  animate,
  useInView,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useChapter } from "@/components/site/ChapterShell";

/** How much of the timeline plays by itself on arrival, so the first frame is never blank. */
const ARRIVAL = 0.085;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * One 0–1 timeline for the About scene, read from the native scroll position.
 * Works with both the desktop chapter scroller and mobile page scrolling.
 * Nothing here moves the scroll position.
 *
 * `full` = desktop-level effects (spring smoothing + particle drift). Phones pass false:
 * native touch scrolling is already smooth, so the extra spring only adds lag and frames.
 */
export function useFilmProgress(
  track: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null>,
  enabled: boolean,
  full = true,
): MotionValue<number> {
  const { active, visit } = useChapter();
  const raw = useMotionValue(0);
  const target = useMotionValue(0);
  const smooth = useSpring(target, {
    stiffness: 170,
    damping: 32,
    mass: 0.35,
    restDelta: 0.0002,
  });
  const arrival = useMotionValue(0);
  const inView = useInView(stage, { amount: 0.35 });
  const [node, setNode] = useState<HTMLElement | null>(null);

  useEffect(() => setNode(track.current), [track, enabled]);

  // The scroll listener only exists while About is the active chapter.
  useEffect(() => {
    if (!node || !enabled || !active) return;
    let frame = 0;
    let distance = 0;
    const measure = () => {
      distance = node.offsetHeight - (stage.current?.offsetHeight ?? window.innerHeight);
    };
    const read = () => (distance > 0 ? clamp(-node.getBoundingClientRect().top / distance) : 0);
    const update = () => {
      frame = 0;
      const value = read();
      raw.set(value);
      if (full) target.set(value);
    };
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    measure();
    const start = read();
    raw.jump(start);
    target.jump(start);
    smooth.jump(start);

    // Layout is measured only when sizes change, not on every scroll frame.
    const sizes = new ResizeObserver(() => {
      measure();
      request();
    });
    sizes.observe(node);
    if (stage.current) sizes.observe(stage.current);

    // Capture phase catches whichever element is scrolling.
    window.addEventListener("scroll", request, { passive: true, capture: true });
    return () => {
      window.removeEventListener("scroll", request, { capture: true });
      sizes.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [node, stage, enabled, active, visit, full, raw, target, smooth]);

  useEffect(() => {
    if (!active || !inView) {
      if (!active) arrival.jump(0);
      return;
    }
    const controls = animate(arrival, 1, {
      duration: 1.5,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [active, visit, inView, arrival]);

  const progress = useTransform(() => {
    const s = smooth.get();
    const r = raw.get();
    return Math.max(full ? s : r, arrival.get() * ARRIVAL);
  });

  // Particle drift (desktop only). --film-p is read only by .arctic-particles.
  // Quantised so the sky is restyled ~200 times per full scroll, not every frame.
  useEffect(() => {
    if (!full || !active || !enabled) return;
    let last = -1;
    const drift = (value: number) => {
      const q = Math.round(value * 200) / 200;
      if (q === last) return;
      last = q;
      document
        .querySelectorAll<HTMLElement>(".arctic-particles")
        .forEach((el) => el.style.setProperty("--film-p", q.toFixed(3)));
    };
    drift(progress.get());
    const stop = progress.on("change", drift);
    return () => {
      stop();
      document
        .querySelectorAll<HTMLElement>(".arctic-particles")
        .forEach((el) => el.style.setProperty("--film-p", "0"));
    };
  }, [full, active, enabled, progress]);

  return progress;
}