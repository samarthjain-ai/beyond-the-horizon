import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme";
import { backgroundImages } from "@/lib/forest-scenes";
import { SkyEvents } from "@/components/arctic/SkyEvents";

type ShootingStar = {
  id: number;
  top: string;
  left: string;
  direction: "ltr" | "rtl";
};

export function ForestScenes() {
  const { environment } = useTheme();
  const [shootingStar, setShootingStar] = useState<ShootingStar | null>(null);
  const starIdRef = useRef(0);
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // On phones the page scrolls natively; nudging the picture by the scroll delta made it
    // shake and it was never eased back, so the offset stays at 0 there.
    const touchScreen = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
    if (reduce || touchScreen) return;

    let frame = 0;
    let lastY = window.scrollY;
    const update = () => {
      frame = 0;
      const chapter = document.querySelector<HTMLElement>(".portfolio-chapter.is-active");
      const chapterY = chapter?.scrollTop ?? 0;
      const pageY = window.scrollY;
      const y = pageY !== 0 ? pageY : chapterY;
      const normalized = Math.max(-1, Math.min(1, (y - lastY) / 180));
      scene.style.setProperty("--scene-x", `${(-normalized * 5).toFixed(2)}px`);
      scene.style.setProperty("--scene-y", `${(normalized * 3).toFixed(2)}px`);
      lastY = y;
    };
    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", requestUpdate, { passive: true });
    const chapter = document.querySelector<HTMLElement>(".portfolio-chapter.is-active");
    chapter?.addEventListener("scroll", requestUpdate, { passive: true });
    update();

    return () => {
      window.removeEventListener("scroll", requestUpdate);
      chapter?.removeEventListener("scroll", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motionAllowed = !motionPreference.matches;
    let nextTimer: number | undefined;
    let finishTimer: number | undefined;
    let disposed = false;

    const clearTimers = () => {
      if (nextTimer !== undefined) window.clearTimeout(nextTimer);
      if (finishTimer !== undefined) window.clearTimeout(finishTimer);
      nextTimer = undefined;
      finishTimer = undefined;
    };

    const scheduleNext = () => {
      // The main shooting star is scroll-driven (SkyEvents). This is only a rare surprise, at night.
      if (disposed || !motionAllowed || document.hidden || environment !== "night") return;
      const minimum = 70_000;
      const maximum = 140_000;
      nextTimer = window.setTimeout(
        () => {
          const direction: ShootingStar["direction"] = Math.random() < 0.5 ? "ltr" : "rtl";
          const left = direction === "ltr" ? 22 + Math.random() * 36 : 42 + Math.random() * 36;
          const star = {
            id: ++starIdRef.current,
            top: `${10 + Math.random() * 22}%`,
            left: `${left}%`,
            direction,
          };
          setShootingStar(star);
          scheduleNext();
          finishTimer = window.setTimeout(() => {
            setShootingStar((current) => (current?.id === star.id ? null : current));
          }, 1_500);
        },
        minimum + Math.random() * (maximum - minimum),
      );
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimers();
        setShootingStar(null);
      } else {
        scheduleNext();
      }
    };
    const onMotionPreferenceChange = (event: MediaQueryListEvent) => {
      motionAllowed = !event.matches;
      clearTimers();
      if (!motionAllowed) setShootingStar(null);
      else scheduleNext();
    };

    scheduleNext();
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionPreference.addEventListener("change", onMotionPreferenceChange);

    return () => {
      disposed = true;
      clearTimers();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionPreference.removeEventListener("change", onMotionPreferenceChange);
    };
  }, [environment]);

  return (
    <div ref={sceneRef} aria-hidden className="forest-scenes" data-env={environment}>
      <div
        className="forest-scene-layer forest-scene-day"
        style={{ backgroundImage: `url("${backgroundImages.day}")` }}
      />
      <div
        className="forest-scene-layer forest-scene-night"
        style={{ backgroundImage: `url("${backgroundImages.night}")` }}
      />
      <SkyEvents environment={environment} />
      {shootingStar && (
        <span
          key={shootingStar.id}
          className="shooting-star"
          data-direction={shootingStar.direction}
          style={{ top: shootingStar.top, left: shootingStar.left }}
        />
      )}
    </div>
  );
}