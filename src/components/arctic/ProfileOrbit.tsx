import { useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "@/lib/theme";
import {
  CelestialOrnament,
  DEFAULT_HANGING_CHARACTER_CONFIG,
  addWindGust,
  ringChime,
  useChapterNavigationController,
  useDragInteractionController,
  type HangingCharacterConfig,
} from "./hanging-character";

type ProfileOrbitProps = {
  avatarUrl?: string | null;
  initials?: string;
  onPull?: () => void;
  config?: Partial<HangingCharacterConfig>;
};

// Same breakpoint the rest of the project uses for "mobile" (see routes/index.tsx).
const MOBILE_QUERY = "(max-width: 767px)";

/**
 * Set to true to also show the ornament on phones. It is off because the previous hanging
 * character was never shown on phones either (no WebGL canvas, no render loop, no listeners),
 * which keeps scrolling smooth there.
 */
const SHOW_ON_MOBILE = false;

/**
 * The hanging ornament that replaces the old character: a crescent moon by day that becomes a
 * warm lantern at night (see hanging-character/CelestialOrnament.tsx).
 *
 * Desktop/tablet only (see SHOW_ON_MOBILE). Resizing across the breakpoint mounts or unmounts it
 * cleanly, and it starts unmounted until the media query has been read.
 */
export function ProfileOrbit(props: ProfileOrbitProps) {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const sync = () => setEnabled(SHOW_ON_MOBILE || !media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  if (!enabled) return null;
  return <ProfileOrbitDesktop {...props} />;
}

/** Slightly smaller on short screens so the whole ornament stays in view. */
function useFitScale(base: number) {
  const [scale, setScale] = useState(base);
  useEffect(() => {
    const update = () => setScale(base * Math.min(1, Math.max(0.72, window.innerHeight / 860)));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [base]);
  return scale;
}

function ProfileOrbitDesktop({ onPull, config: configOverrides }: ProfileOrbitProps) {
  const { environment } = useTheme();
  const reducedMotion = useReducedMotion() ?? false;
  const config = useMemo(
    () => ({ ...DEFAULT_HANGING_CHARACTER_CONFIG, ...configOverrides }),
    [configOverrides],
  );
  const scale = useFitScale(config.characterScale);
  const duskRef = useRef(0);

  const navigation = useChapterNavigationController(onPull, config.animationDuration);
  const drag = useDragInteractionController(config, () => {
    // A deliberate pull is answered with one soft chime (never more than that), then the chapter changes.
    ringChime(0.8, duskRef.current, true);
    navigation();
  });

  // Scrolling and changing chapter lend the wind a little breath, so the ornament feels the
  // same movement as the scenery. Never a sound of its own: the chime has its own quiet-gap rule.
  useEffect(() => {
    if (reducedMotion) return;
    let lastPosition = window.scrollY;
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const activeChapter = document.querySelector<HTMLElement>(".portfolio-chapter.is-active");
        const position = window.scrollY !== 0 ? window.scrollY : (activeChapter?.scrollTop ?? 0);
        const delta = Math.abs(position - lastPosition);
        lastPosition = position;
        if (delta >= 2) addWindGust(Math.min(0.12, delta / 900));
      });
    };
    const onChapter = () => addWindGust(0.3);

    // Capture phase catches whichever element scrolls (chapter on desktop, page on mobile).
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("portfolio:chapter", onChapter);
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("portfolio:chapter", onChapter);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  return (
    <CelestialOrnament
      environment={environment}
      scale={scale}
      chainLength={config.ropeLength + 60}
      reducedMotion={reducedMotion}
      dragOffset={drag.dragOffset}
      isDragging={drag.isDragging}
      duskRef={duskRef}
      dragHandlers={{
        onPointerDown: drag.onPointerDown,
        onPointerMove: drag.onPointerMove,
        onPointerUp: drag.onPointerUp,
        onPointerCancel: drag.onPointerCancel,
        onLostPointerCapture: drag.onLostPointerCapture,
      }}
    />
  );
}