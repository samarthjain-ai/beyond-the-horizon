/**
 * Shared wind for everything that hangs in the scene.
 *
 * One tiny module-level controller, no timers and no loop of its own: whoever animates
 * (the ornament's render loop today, anything else tomorrow) calls `getWind(now)` once per
 * frame. Calling it again with the same timestamp is free.
 *
 * What it models
 *  - A slow, always-present breeze that drifts between about 5 % and 55 % strength.
 *  - Now and then (every 9–20 s) a soft gust that swells and fades over 2.5–4 s.
 *  - Direction: mostly right → left, the way the scenery drifts. Small eddies can briefly
 *    ease the push, so it never reads as a constant fan.
 *  - `addWindGust()` lets scrolling lend a little extra breath, decaying within ~1.5 s.
 *
 * Gust listeners (`onWindGust`) are told when a gust peaks. They decide what to do (the
 * ornament uses it to occasionally ring a chime); the controller never makes sound itself.
 */

export type WindSample = {
  /** Signed horizontal push, about −1 … 0.15. Negative = blowing right → left. */
  push: number;
  /** Overall strength, 0 … 1 (never negative). */
  strength: number;
};

type GustListener = (strength: number) => void;

const FIRST_GUST_MS = [5000, 10000] as const;
const GUST_GAP_MS = [9000, 20000] as const;
const GUST_LENGTH_MS = [2600, 4400] as const;
const GUST_SIZE = [0.3, 0.6] as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const between = (range: readonly [number, number]) => range[0] + Math.random() * (range[1] - range[0]);

const listeners = new Set<GustListener>();
const sample: WindSample = { push: -0.3, strength: 0.3 };

let lastNow = -1;
let nextGustAt = -1;
let gustStart = 0;
let gustLength = 0;
let gustSize = 0;
let gustPeaked = true;
let scrollBreath = 0;
let scrollAnnounced = false;

function announce(strength: number) {
  listeners.forEach((listener) => listener(strength));
}

/** Smooth, repeatable-free noise in −1 … 1. `phase` gives every object its own breeze. */
export function windNoise(seconds: number, phase = 0) {
  return (
    0.6 * Math.sin(seconds * 1.31 + phase) +
    0.4 * Math.sin(seconds * 2.87 + phase * 1.73 + 1.1)
  );
}

/** Advance the wind to `now` (ms, e.g. performance.now()) and return the shared sample. */
export function getWind(now: number): WindSample {
  if (now === lastNow) return sample;
  const dt = lastNow < 0 ? 0 : clamp((now - lastNow) / 1000, 0, 0.1);
  lastNow = now;
  const t = now / 1000;

  if (nextGustAt < 0) nextGustAt = now + between(FIRST_GUST_MS);
  if (now >= nextGustAt) {
    gustStart = now;
    gustLength = between(GUST_LENGTH_MS);
    gustSize = between(GUST_SIZE);
    gustPeaked = false;
    nextGustAt = now + gustLength + between(GUST_GAP_MS);
  }

  let gust = 0;
  const u = (now - gustStart) / gustLength;
  if (gustLength > 0 && u >= 0 && u <= 1) {
    gust = gustSize * Math.sin(Math.PI * u) ** 2;
    if (!gustPeaked && u >= 0.5) {
      gustPeaked = true;
      announce(gustSize);
    }
  }

  scrollBreath *= Math.exp(-dt / 1.4);
  if (scrollBreath < 0.3) scrollAnnounced = false;

  const base =
    0.3 + 0.12 * Math.sin(t * 0.21 + 0.7) + 0.08 * Math.sin(t * 0.53 + 2.1) + 0.05 * Math.sin(t * 1.1 + 4);
  const strength = clamp(base + gust + scrollBreath, 0, 1);
  // Eddies: they can ease or briefly turn the push, but on average it blows right → left.
  const eddy = 0.22 * Math.sin(t * 0.83 + 1.7) * Math.sin(t * 0.37);
  sample.strength = strength;
  sample.push = clamp(-strength + eddy * (0.4 + strength) * 0.5, -1, 0.15);
  return sample;
}

/**
 * A little extra breath from scrolling (0 … ~0.5 per call). Always blows the same way as the
 * scenery. A listener is told only once the breath is strong, and only once per swell.
 */
export function addWindGust(amount: number) {
  scrollBreath = clamp(scrollBreath + amount, 0, 0.9);
  if (scrollBreath > 0.6 && !scrollAnnounced) {
    scrollAnnounced = true;
    announce(scrollBreath);
  }
}

/** Be told when a gust peaks (strength 0 … 1). Returns the unsubscribe function. */
export function onWindGust(listener: GustListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}