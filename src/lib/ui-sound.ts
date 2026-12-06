/**
 * Interface sounds, all synthesised with Web Audio (no audio files).
 *
 * - Nothing plays until the visitor has switched sound on (setUiSoundEnabled / setMaster).
 * - One shared AudioContext (getAudioContext) is used by the ambience and the hover chime too,
 *   so the page never holds more than one.
 * - setUiSoundVolume scales the character sounds ("pull", "bell") used by Fluppy.
 * - The old scroll/section chime, the click blip and the success arpeggio are gone.
 *   The hover chime (playHoverChime) is the site's one signature interface sound.
 */
import { CUSTOM_HOVER_URL, loadAudioBuffer } from "@/lib/custom-audio";

type UiSound = "pull" | "bell";

let enabled = false;
let volume = 0.7;
let context: AudioContext | null = null;

export function setUiSoundEnabled(value: boolean) {
  enabled = value;
}

export function setUiSoundVolume(value: number) {
  volume = Math.min(1, Math.max(0, value));
}

/** The shared context. Create it from a click or tap so mobile browsers allow it to run. */
export function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  context ??= new Ctor();
  return context;
}

function ready(): AudioContext | null {
  if (!enabled || volume <= 0.01) return null;
  return getAudioContext();
}

/** Resume the shared context if the browser suspended it (tab hidden, iOS interruption). */
export function resumeAudioContext() {
  if (context && context.state !== "running" && !document.hidden) void context.resume().catch(() => {});
}

export type CrystalOptions = {
  /** Fundamental in Hz. Default about F6. */
  base?: number;
  /** Multiplies every partial's decay time. 1 ≈ 2 s ring, 0.5 ≈ 1 s. */
  decay?: number;
};

/**
 * A delicate crystal glass, touched once. Scheduled on any BaseAudioContext so it can also be
 * rendered offline for testing. Returns the chime's output gain so a newer chime can fade it.
 *
 * Glass rings with inharmonic overtones (roughly 1 : 2.32 : 4.25 : 6.63) that die away faster
 * than the fundamental. A second, very slightly detuned fundamental gives the slow shimmer
 * of a real glass. A 25 ms band-passed noise tick is the touch. Low peak, soft attack,
 * low-passed so nothing is sharp.
 */
export function scheduleCrystalChime(
  ctx: BaseAudioContext,
  destination: AudioNode,
  when: number,
  level: number,
  { base = 1397, decay = 1 }: CrystalOptions = {},
): GainNode {
  const out = ctx.createGain();
  const soften = ctx.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 6800;
  soften.Q.value = 0.5;
  out.connect(soften).connect(destination);

  const peak = 0.05 * level;
  const partials = [
    { ratio: 1, gain: 1, decay: 2.1 },
    { ratio: 1.0035, gain: 0.55, decay: 1.9 },
    { ratio: 2.32, gain: 0.26, decay: 1.2 },
    { ratio: 4.25, gain: 0.1, decay: 0.7 },
    { ratio: 6.63, gain: 0.04, decay: 0.4 },
  ];
  let longest: OscillatorNode | null = null;
  let longestEnd = 0;
  for (const p of partials) {
    const length = p.decay * decay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = base * p.ratio;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * p.gain), when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain).connect(out);
    osc.start(when);
    osc.stop(when + length + 0.05);
    if (length > longestEnd) {
      longestEnd = length;
      longest = osc;
    }
  }
  // Release the graph once the ring has finished.
  if (longest) longest.onended = () => out.disconnect();

  // The touch.
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.03));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const tick = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const tickGain = ctx.createGain();
  band.type = "bandpass";
  band.frequency.value = 5200;
  band.Q.value = 1.1;
  tickGain.gain.value = 0.22 * peak;
  tick.buffer = buffer;
  tick.connect(band).connect(tickGain).connect(out);
  tick.start(when);
  return out;
}

// Hover pitches: a few neighbouring notes of one pentatonic scale, so any order sounds
// pleasant and nothing ever reads as a melody. Roughly D6 E6 G6 A6.
const HOVER_PITCHES = [1174.7, 1318.5, 1568, 1760];
let lastPitch = -1;
let lastChime: GainNode | null = null;
let hoverFile: AudioBuffer | null = null;

/** Fetch your hover file (public/assets/audio/hover.mp3) if there is one. Called when sound is switched on. */
export function preloadHoverSound() {
  const ctx = getAudioContext();
  if (!ctx || hoverFile) return;
  void loadAudioBuffer(ctx, CUSTOM_HOVER_URL).then((buffer) => {
    hoverFile = buffer;
  });
}

/**
 * The signature hover sound: one short crystal touch, about a second long. A new chime
 * gently fades the previous one out (about 0.1 s), so quick sweeps never pile up.
 * The caller decides whether sound is allowed; this only plays.
 */
export function playHoverChime(level: number) {
  if (level <= 0.01) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const go = () => {
    const now = ctx.currentTime;
    if (lastChime) {
      lastChime.gain.cancelScheduledValues(now);
      lastChime.gain.setTargetAtTime(0, now, 0.04);
    }
    if (hoverFile) {
      const source = ctx.createBufferSource();
      const bus = ctx.createGain();
      bus.gain.value = 0.8 * level;
      source.buffer = hoverFile;
      source.connect(bus).connect(ctx.destination);
      source.onended = () => bus.disconnect();
      source.start(now + 0.01);
      lastChime = bus;
      return;
    }
    let index = Math.floor(Math.random() * HOVER_PITCHES.length);
    if (index === lastPitch) index = (index + 1) % HOVER_PITCHES.length;
    lastPitch = index;
    const base = HOVER_PITCHES[index] * (1 + (Math.random() - 0.5) * 0.01);
    lastChime = scheduleCrystalChime(ctx, ctx.destination, now + 0.01, level, { base, decay: 0.5 });
  };
  if (ctx.state === "running") go();
  else void ctx.resume().then(go, () => {});
}

/**
 * Character sounds used by Fluppy. Kept as they were; the
 * generic click and success sounds were removed.
 */
export function playUiSound(kind: UiSound = "bell") {
  const ctx = ready();
  if (!ctx) return;

  void ctx.resume().then(() => {
    const now = ctx.currentTime;
    if (kind === "bell") {
      // Small brass bell: a bright strike with inharmonic partials that ring out and fade.
      [
        [1318.5, 0.05, 1.1],
        [2217, 0.03, 0.7],
        [3520, 0.012, 0.35],
      ].forEach(([freq, peak, len]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * volume), now + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + len);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now);
        osc.stop(now + len + 0.02);
      });
      return;
    }
    const notes = [330, 494, 784];
    notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, now + index * 0.055);
      gain.gain.setValueAtTime(0.0001, now + index * 0.055);
      gain.gain.exponentialRampToValueAtTime(
        Math.max(0.0001, 0.07 * volume),
        now + index * 0.055 + 0.012,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.055 + 0.13);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(now + index * 0.055);
      oscillator.stop(now + index * 0.055 + 0.13);
    });
  });
}