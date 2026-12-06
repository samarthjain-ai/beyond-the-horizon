import { useSyncExternalStore } from "react";
import { setUiSoundEnabled, setUiSoundVolume, getAudioContext, preloadHoverSound } from "@/lib/ui-sound";
import { setAmbienceLevel, startAmbience, stopAmbience } from "@/lib/ambience";

/**
 * One place for the site's audio preferences.
 *
 * - master:          all sound. ON by default (see enableSoundByDefault). Browsers hold audio back
 *                    until the visitor's first click, tap or key press, so if needed it is heard from
 *                    that moment. Stays off if the visitor switched it off themselves earlier.
 * - ambience:        the quiet winter-forest background.            ambienceVolume: 0–1
 * - hover:           the crystal chime on hover / tap / keyboard.   hoverVolume:    0–1
 *
 * Everything except `master` is remembered in localStorage (the site already uses it for the
 * theme). The master switch also broadcasts "portfolio:sound". hoverVolume scales the interface
 * sounds ("pull", "bell") in ui-sound.
 */
export type AudioState = {
  master: boolean;
  ambience: boolean;
  ambienceVolume: number;
  hover: boolean;
  hoverVolume: number;
};

const KEY = "portfolio:audio";
const MUTED_KEY = "portfolio:audio:muted"; // set only when the visitor turns sound off themselves
const DEFAULTS: AudioState = {
  master: false,
  ambience: true,
  ambienceVolume: 0.4,
  hover: true,
  hoverVolume: 0.7,
};

let state: AudioState = DEFAULTS;
let hydrated = false;
const listeners = new Set<() => void>();

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function commit(patch: Partial<AudioState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function persist() {
  try {
    const { ambience, ambienceVolume, hover, hoverVolume } = state;
    localStorage.setItem(KEY, JSON.stringify({ ambience, ambienceVolume, hover, hoverVolume }));
  } catch {
    /* private mode: preferences simply last for this visit */
  }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  let saved: Partial<AudioState> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<AudioState>;
  } catch {
    /* unreadable: use defaults */
  }
  const num = (v: unknown, fallback: number) => (typeof v === "number" ? clamp(v) : fallback);
  const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
  state = {
    ...state,
    ambience: bool(saved.ambience, DEFAULTS.ambience),
    ambienceVolume: num(saved.ambienceVolume, DEFAULTS.ambienceVolume),
    hover: bool(saved.hover, DEFAULTS.hover),
    hoverVolume: num(saved.hoverVolume, DEFAULTS.hoverVolume),
  };
  setUiSoundVolume(state.hoverVolume);
}

export function subscribeAudio(listener: () => void) {
  hydrate();
  listeners.add(listener);
  // Pick up the saved values right after the first subscription (after hydration, no mismatch).
  queueMicrotask(listener);
  return () => listeners.delete(listener);
}

export const getAudioState = () => state;
export const getServerAudioState = () => DEFAULTS;
export const useAudioSettings = () =>
  useSyncExternalStore(subscribeAudio, getAudioState, getServerAudioState);

function visitorMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Master switch. Turning it on must happen in a click or tap: that is what lets audio run.
 *  `automatic` is for the first-gesture auto-start: it never changes the saved "muted" choice. */
export function setMaster(on: boolean, automatic = false) {
  hydrate();
  if (!automatic) {
    try {
      if (on) localStorage.removeItem(MUTED_KEY);
      else localStorage.setItem(MUTED_KEY, "1");
    } catch {
      /* private mode: the choice lasts for this visit only */
    }
  }
  if (state.master === on) return;
  setUiSoundEnabled(on);
  commit({ master: on });
  if (on) {
    void getAudioContext()?.resume().catch(() => {});
    preloadHoverSound();
    if (state.ambience) startAmbience(state.ambienceVolume);
  } else {
    stopAmbience();
  }
  window.dispatchEvent(new CustomEvent("portfolio:sound", { detail: on }));
}

export function setAmbience(on: boolean) {
  commit({ ambience: on });
  persist();
  if (!state.master) return;
  if (on) startAmbience(state.ambienceVolume);
  else stopAmbience();
}

export function setAmbienceVolume(value: number) {
  const volume = clamp(value);
  commit({ ambienceVolume: volume });
  persist();
  setAmbienceLevel(volume);
}

export function setHover(on: boolean) {
  commit({ hover: on });
  persist();
}

export function setHoverVolume(value: number) {
  const volume = clamp(value);
  setUiSoundVolume(volume);
  commit({ hoverVolume: volume });
  persist();
}

/**
 * Sound is ON by default. It is switched on as soon as the page loads, so the speaker shows
 * "on" straight away. Browsers only let audio actually play after the visitor's first click, tap
 * or key press (unless they have allowed autoplay for the site), so if the browser holds it back,
 * the ambience starts the moment that first interaction happens.
 * Nothing happens if the visitor switched sound off themselves on an earlier visit.
 * Returns a cleanup function.
 */
export function enableSoundByDefault() {
  if (typeof window === "undefined" || visitorMuted()) return () => {};
  if (!getAudioState().master) setMaster(true, true); // tries to start right away

  const events = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
  const detach = () => events.forEach((name) => window.removeEventListener(name, onGesture, true));

  function onGesture(event: Event) {
    const target = event.target;
    // The sound button handles its own press; Escape is not a real gesture.
    if (target instanceof Element && target.closest("[data-sound-toggle]")) return;
    if (event instanceof KeyboardEvent && event.key === "Escape") return;
    if (!getAudioState().master) return detach(); // the visitor switched it off
    const ctx = getAudioContext();
    if (!ctx) return detach();
    // Touch screens only count pointerup/touchend, so keep listening until it is really running.
    void ctx.resume().then(
      () => {
        if (ctx.state !== "running") return;
        if (getAudioState().master && getAudioState().ambience) startAmbience(getAudioState().ambienceVolume);
        detach();
      },
      () => {},
    );
  }

  events.forEach((name) => window.addEventListener(name, onGesture, true));
  return detach;
}