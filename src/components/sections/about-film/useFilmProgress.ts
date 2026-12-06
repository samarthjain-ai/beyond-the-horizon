import { useEffect, useState, type RefObject } from "react";
import {
  animate,
  useInView,
  useMotionValue,
  useMotionValueEvent,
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
 */
export function useFilmProgress(
  track: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null>,
  enabled: boolean,
): MotionValue<number> {
  const { active, visit } = useChapter();
  const raw = useMotionValue(0);
  const smooth = useSpring(raw, {
    stiffness: 170,
    damping: 32,
    mass: 0.35,
    restDelta: 0.0002,
  });
  const arrival = useMotionValue(0);
  const inView = useInView(stage, { amount: 0.35 });
  const [node, setNode] = useState<HTMLElement | null>(null);

  useEffect(() => setNode(track.current), [track, enabled]);

  useEffect(() => {
    if (!node || !enabled) return;
    let frame = 0;
    const read = () => {
      const distance = node.offsetHeight - (stage.current?.offsetHeight ?? window.innerHeight);
      return distance > 0 ? clamp(-node.getBoundingClientRect().top / distance) : 0;
    };
    const update = () => {
      frame = 0;
      raw.set(read());
    };
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    raw.jump(read());
    smooth.jump(raw.get());
    // Capture phase catches whichever element is scrolling.
    window.addEventListener("scroll", request, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", request);
    return () => {
      window.removeEventListener("scroll", request, { capture: true });
      window.removeEventListener("resize", request);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [node, stage, enabled, active, visit, raw, smooth]);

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

  const progress = useTransform(() => Math.max(smooth.get(), arrival.get() * ARRIVAL));

  // Drift the particles with the same timeline (--film-p is only read by .arctic-particles;
  // writing it on .forest-scenes restyled the whole sky for nothing).
  const drift = (value: number) => {
    document
      .querySelectorAll<HTMLElement>(".arctic-particles")
      .forEach((el) => el.style.setProperty("--film-p", value.toFixed(4)));
  };
  useMotionValueEvent(progress, "change", (value) => {
    if (active && enabled) drift(value);
  });
  useEffect(() => {
    if (active && enabled) drift(progress.get());
    return () => drift(0);
  }, [active, enabled, progress]);

  return progress;
}