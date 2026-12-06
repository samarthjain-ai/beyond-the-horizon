/**
 * Single source of truth for motion across the portfolio.
 */
import type { Transition } from "framer-motion";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.4, 0, 0.2, 1] as const;

export const DURATION = {
  micro: 0.18,
  fast: 0.28,
  base: 0.5,
} as const;

/** Entrance travel in px. Deliberately small: nothing ever leaves the viewport. */
export const DISTANCE = 14;

export const STAGGER = 0.06;
export const STAGGER_MAX_STEPS = 5;

export function staggerDelay(index: number, base = 0): number {
  return base + Math.min(Math.max(index, 0), STAGGER_MAX_STEPS) * STAGGER;
}

export const entranceTransition = (delay = 0): Transition => ({
  duration: DURATION.base,
  ease: EASE_OUT,
  delay,
});

export const overlayTransition: Transition = { duration: DURATION.fast, ease: EASE_OUT };

export const hoverLift = { y: -4, transition: { duration: DURATION.micro, ease: EASE_OUT } };
export const tapPress = { scale: 0.985, transition: { duration: 0.1, ease: EASE_OUT } };