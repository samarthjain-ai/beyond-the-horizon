/**
 * The ornament's chime. Entirely synthesised with the site's existing crystal-glass voice
 * (scheduleCrystalChime in lib/ui-sound.ts), so there is no audio file, no download and no
 * new dependency.
 *
 * It only rings when ALL of this is true:
 *  - the visitor has sound on (master switch) and the chime volume is above zero
 *    (it follows the same volume slider as the hover chime);
 *  - the browser has actually unlocked audio (the shared context is running). It never tries
 *    to force it, so autoplay restrictions are respected and nothing is queued for later;
 *  - the tab is visible and the visitor has not asked for reduced motion;
 *  - at least MIN_GAP_MS has passed since the last ring (unless the visitor pulled it themselves).
 *
 * Day and night sound different: day is a bright, airy glass; night is a lower, warmer,
 * longer-ringing glass. Notes come from one pentatonic set per time of day, so any order is
 * pleasant, and the same note is never repeated back to back.
 */
import { getAudioContext, scheduleCrystalChime } from "@/lib/ui-sound";
import { getAudioState } from "@/lib/audio-settings";

// Roughly E6 G6 A6 C7 (day) and A5 C6 D6 E6 (night).
const DAY_NOTES = [1318.5, 1568, 1760, 2093];
const NIGHT_NOTES = [880, 1046.5, 1174.7, 1318.5];

/** Quietest gap between two wind-driven rings. */
export const MIN_GAP_MS = 9000;

let lastRingAt = -Infinity;
let lastNote = -1;

export function canRingChime() {
  if (typeof window === "undefined" || document.hidden) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const state = getAudioState();
  return state.master && state.hoverVolume > 0.01;
}

/**
 * Ring one to three soft notes.
 * @param strength 0…1, how hard the wind (or the visitor) moved it. Stronger = a note more, a touch louder.
 * @param night    0 (daylight) … 1 (night), picks the tone.
 * @param force    skip the quiet-gap rule (a deliberate pull by the visitor).
 * @returns true if it rang.
 */
export function ringChime(strength: number, night: number, force = false): boolean {
  if (!canRingChime()) return false;
  const now = performance.now();
  if (!force && now - lastRingAt < MIN_GAP_MS) return false;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== "running") return false;

  lastRingAt = now;
  const isNight = night >= 0.5;
  const notes = isNight ? NIGHT_NOTES : DAY_NOTES;
  const count = Math.min(3, 1 + (strength > 0.55 ? 1 : 0) + (Math.random() < 0.35 ? 1 : 0));
  const level = getAudioState().hoverVolume * (0.5 + 0.35 * Math.min(1, strength));

  let when = ctx.currentTime + 0.02;
  for (let i = 0; i < count; i++) {
    let index = Math.floor(Math.random() * notes.length);
    if (index === lastNote) index = (index + 1) % notes.length;
    lastNote = index;
    const base = notes[index] * (1 + (Math.random() - 0.5) * 0.008);
    scheduleCrystalChime(ctx, ctx.destination, when, level * (1 - i * 0.18), {
      base,
      decay: isNight ? 1.15 : 0.8,
    });
    when += 0.15 + Math.random() * 0.2;
  }
  return true;
}