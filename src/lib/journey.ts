import { useEffect } from "react";
import { motionValue } from "framer-motion";

/**
 * The one shared scroll clock for the whole site.
 *   journeyProgress → 0..1 across every chapter (Home → Closing)
 *   chapterProgress → 0..1 inside the chapter that is on screen
 * Both are also written as CSS variables (--journey, --chapter-p) so effects can read them
 * with calc() and no React re-render. They are written only on the elements that use them
 * (the scene and Fluppy), not on .portfolio-home: a custom property changed on an ancestor
 * invalidates the style of every descendant, and on mobile all nine chapters are in the DOM.
 * Nothing here moves or blocks scrolling.
 */
export const journeyProgress = motionValue(0);
export const chapterProgress = motionValue(0);

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const SCOPES = ".forest-scenes, .fluppy-layer";

export function useJourneyDriver(activeIndex: number, count: number, isMobile: boolean) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".portfolio-home");
    if (!root) return;
    let targets: HTMLElement[] = [];
    const scopes = () => {
      if (targets.length === 0 || targets.some((el) => !el.isConnected))
        targets = Array.from(root.querySelectorAll<HTMLElement>(SCOPES));
      return targets;
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const read = () => {
      let inner = 0;
      if (isMobile) {
        const chapter = document.querySelectorAll<HTMLElement>("[data-chapter]")[activeIndex];
        if (chapter) {
          const room = chapter.offsetHeight - window.innerHeight;
          inner = room > 0 ? clamp(-chapter.getBoundingClientRect().top / room) : 0;
        }
      } else {
        const chapter = document.querySelector<HTMLElement>(".portfolio-chapter.is-active");
        if (chapter) {
          const room = chapter.scrollHeight - chapter.clientHeight;
          inner = room > 0 ? clamp(chapter.scrollTop / room) : 0;
        }
      }
      return { inner, total: count > 1 ? clamp((activeIndex + inner) / (count - 1)) : 0 };
    };

    const update = () => {
      frame = 0;
      const { inner, total } = reduce.matches ? { inner: 0, total: 0 } : read();
      if (Math.abs(inner - chapterProgress.get()) < 0.0005 && total === journeyProgress.get())
        return;
      chapterProgress.set(inner);
      journeyProgress.set(total);
      const chapterValue = inner.toFixed(4);
      const journeyValue = total.toFixed(4);
      scopes().forEach((el) => {
        el.style.setProperty("--chapter-p", chapterValue);
        el.style.setProperty("--journey", journeyValue);
      });
    };
    const request = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    // Capture phase catches whichever element scrolls (chapter on desktop, page on mobile).
    window.addEventListener("scroll", request, { passive: true, capture: true });
    window.addEventListener("resize", request);
    reduce.addEventListener("change", request);
    return () => {
      window.removeEventListener("scroll", request, { capture: true });
      window.removeEventListener("resize", request);
      reduce.removeEventListener("change", request);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [activeIndex, count, isMobile]);
}