/**
 * Background ambience: a quiet winter forest, synthesised with Web Audio.
 * If you add public/assets/audio/ambience.mp3 (see custom-audio.ts) that file plays instead.
 *
 * No audio files, so nothing is downloaded and there is no loop point to hear:
 *  - wind: looped pink noise (crossfaded so the buffer wraps without a click), shaped by
 *    three filters whose volume and tone drift on slow LFOs of unrelated lengths (19, 27, 41 s),
 *    so the pattern never repeats in a way the ear can follow;
 *  - a soft open-fifth pad (A2 E3 A3 B3 E4) whose voices swell and fade independently;
 *  - now and then (every 12–28 s) one very quiet high note from the same scale, with a long
 *    echo, like a star. Never a melody.
 *
 * Starts only from startAmbience(), which must be called from a click or tap. Fades in over
 * 4 s and out over 2 s. dispose() stops and disconnects everything.
 */
import { getAudioContext } from "@/lib/ui-sound";
import { CUSTOM_AMBIENCE_URL, loadAudioBuffer, makeSeamlessLoop } from "@/lib/custom-audio";

const NOISE_SECONDS = 12;
const CROSSFADE_SECONDS = 2;
const FADE_IN = 4;
const FADE_OUT = 2;
/** Slider (0–1) to gain. Quiet on purpose: at the default setting this sits well under speech. */
const MAX_GAIN = 0.55;
export const levelToGain = (level: number) => MAX_GAIN * Math.pow(Math.min(1, Math.max(0, level)), 1.5);

/** Pink noise whose end flows into its start, so a looping source has no audible seam. */
export function createLoopingPinkNoise(ctx: BaseAudioContext, seconds = NOISE_SECONDS) {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const fade = Math.floor(rate * CROSSFADE_SECONDS);
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    // Paul Kellet's economy pink-noise filter, run for `length + fade` samples.
    const raw = new Float32Array(length + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < raw.length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      if (i < fade) {
        const t = i / fade; // equal-power crossfade of the overhang into the start
        data[i] = raw[i] * Math.sin((t * Math.PI) / 2) + raw[length + i] * Math.cos((t * Math.PI) / 2);
      } else {
        data[i] = raw[i];
      }
    }
  }
  return buffer;
}

const SPARKLE_NOTES = [659.25, 783.99, 880, 987.77, 1174.66, 1318.5]; // E5 G5 A5 B5 D6 E6

/** One very quiet, slow-blooming high note. Exposed so it can be rendered offline. */
export function scheduleSparkle(ctx: BaseAudioContext, destination: AudioNode, when: number, note: number) {
  const out = ctx.createGain();
  out.connect(destination);
  [
    { ratio: 1, gain: 1, decay: 3.8 },
    { ratio: 2.01, gain: 0.12, decay: 2.2 },
  ].forEach((p) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = note * p.ratio;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.02 * p.gain, when + 0.4); // soft bloom, no strike
    gain.gain.exponentialRampToValueAtTime(0.0001, when + p.decay);
    osc.connect(gain).connect(out);
    osc.start(when);
    osc.stop(when + p.decay + 0.05);
    osc.onended = () => gain.disconnect();
  });
}

export type AmbienceEngine = {
  setLevel: (level: number, seconds?: number) => void;
  fadeIn: (seconds?: number) => void;
  fadeOut: (seconds?: number) => void;
  /** Schedule one sparkle now (the engine's own timer calls this). */
  sparkle: (when?: number) => void;
  dispose: () => void;
};

/** Build the whole soundscape on any context. Everything is silent until fadeIn(). */
export function buildAmbience(ctx: BaseAudioContext, destination: AudioNode): AmbienceEngine {
  const master = ctx.createGain();
  master.gain.value = 0;
  const bus = ctx.createBiquadFilter(); // takes the edge off everything
  bus.type = "lowpass";
  bus.frequency.value = 5200;
  bus.Q.value = 0.4;
  bus.connect(master).connect(destination);

  const nodes: AudioNode[] = [master, bus];
  const sources: (AudioScheduledSourceNode)[] = [];

  // ── wind ──────────────────────────────────────────────────────────────
  const noise = createLoopingPinkNoise(ctx);
  const winds = [
    { type: "lowpass" as const, freq: 300, q: 0.4, level: 1.0, period: 19, drift: 0.4 }, // the air
    { type: "bandpass" as const, freq: 850, q: 0.6, level: 0.5, period: 27, drift: 0.55 }, // the breath through branches
    { type: "bandpass" as const, freq: 2600, q: 0.7, level: 0.07, period: 41, drift: 0.7 }, // faint snow hiss
  ];
  const windBus = ctx.createGain();
  windBus.gain.value = 0.55;
  windBus.connect(bus);
  nodes.push(windBus);
  winds.forEach((w, i) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.playbackRate.value = 1 + (i - 1) * 0.013; // layers drift apart, so they never line up
    const filter = ctx.createBiquadFilter();
    filter.type = w.type;
    filter.frequency.value = w.freq;
    filter.Q.value = w.q;
    const gain = ctx.createGain();
    gain.gain.value = w.level * 0.6;
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.frequency.value = 1 / w.period;
    lfoDepth.gain.value = w.level * 0.4;
    lfo.connect(lfoDepth).connect(gain.gain);
    const lfoTone = ctx.createOscillator();
    const lfoToneDepth = ctx.createGain();
    lfoTone.frequency.value = 1 / (w.period * 1.37);
    lfoToneDepth.gain.value = w.freq * w.drift * 0.5;
    lfoTone.connect(lfoToneDepth).connect(filter.frequency);
    src.connect(filter).connect(gain).connect(windBus);
    const offset = Math.random() * (NOISE_SECONDS - 1);
    src.start(0, offset);
    lfo.start();
    lfoTone.start();
    sources.push(src, lfo, lfoTone);
    nodes.push(filter, gain, lfoDepth, lfoToneDepth);
  });

  // ── pad: open fifths, each voice swelling on its own clock ─────────────
  const padBus = ctx.createGain();
  padBus.gain.value = 0.05;
  const padTone = ctx.createBiquadFilter();
  padTone.type = "lowpass";
  padTone.frequency.value = 1100;
  padTone.Q.value = 0.3;
  padBus.connect(padTone).connect(bus);
  nodes.push(padBus, padTone);
  [
    { hz: 110, period: 37 },
    { hz: 164.81, period: 43 },
    { hz: 220, period: 53 },
    { hz: 246.94, period: 31 },
    { hz: 329.63, period: 47 },
  ].forEach((v) => {
    const voice = ctx.createGain();
    voice.gain.value = 0.5;
    const swell = ctx.createOscillator();
    const swellDepth = ctx.createGain();
    swell.frequency.value = 1 / v.period;
    swellDepth.gain.value = 0.4;
    swell.connect(swellDepth).connect(voice.gain);
    [-4, 4].forEach((cents) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = v.hz;
      osc.detune.value = cents;
      osc.connect(voice);
      osc.start();
      sources.push(osc);
    });
    voice.connect(padBus);
    swell.start();
    sources.push(swell);
    nodes.push(voice, swellDepth);
  });

  // ── sparkles: one echo, shared ─────────────────────────────────────────
  const sparkleDry = ctx.createGain();
  const echo = ctx.createDelay(1);
  const echoBack = ctx.createGain();
  const echoTone = ctx.createBiquadFilter();
  const echoWet = ctx.createGain();
  echo.delayTime.value = 0.55;
  echoBack.gain.value = 0.45;
  echoTone.type = "lowpass";
  echoTone.frequency.value = 2600;
  echoWet.gain.value = 0.6;
  sparkleDry.connect(bus);
  sparkleDry.connect(echo);
  echo.connect(echoTone).connect(echoBack).connect(echo);
  echoTone.connect(echoWet).connect(bus);
  nodes.push(sparkleDry, echo, echoBack, echoTone, echoWet);

  let lastNote = -1;
  const sparkle = (when = ctx.currentTime + 0.05) => {
    let i = Math.floor(Math.random() * SPARKLE_NOTES.length);
    if (i === lastNote) i = (i + 2) % SPARKLE_NOTES.length;
    lastNote = i;
    scheduleSparkle(ctx, sparkleDry, when, SPARKLE_NOTES[i]);
  };

  let level = 0;
  const ramp = (target: number, seconds: number) => {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.setTargetAtTime(target, now, Math.max(0.05, seconds) / 3); // ~95 % of the way in `seconds`
  };

  return {
    setLevel(next, seconds = 0.25) {
      level = next;
      ramp(levelToGain(next), seconds);
    },
    fadeIn(seconds = FADE_IN) {
      ramp(levelToGain(level), seconds);
    },
    fadeOut(seconds = FADE_OUT) {
      ramp(0, seconds);
    },
    sparkle,
    dispose() {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* already stopped */
        }
      });
      nodes.forEach((n) => n.disconnect());
      sources.length = 0;
      nodes.length = 0;
    },
  };
}

/** Your own recording as the ambience: looped without a gap, same fades and volume control. */
export function buildFileAmbience(ctx: BaseAudioContext, destination: AudioNode, file: AudioBuffer): AmbienceEngine {
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(destination);
  const source = ctx.createBufferSource();
  source.buffer = makeSeamlessLoop(ctx, file);
  source.loop = true;
  source.connect(master);
  source.start();

  let level = 0;
  const ramp = (target: number, seconds: number) => {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.setTargetAtTime(target, now, Math.max(0.05, seconds) / 3);
  };
  const gainFor = (l: number) => 0.7 * Math.pow(Math.min(1, Math.max(0, l)), 1.5);
  return {
    setLevel(next, seconds = 0.25) {
      level = next;
      ramp(gainFor(next), seconds);
    },
    fadeIn(seconds = FADE_IN) {
      ramp(gainFor(level), seconds);
    },
    fadeOut(seconds = FADE_OUT) {
      ramp(0, seconds);
    },
    sparkle() {},
    dispose() {
      try {
        source.stop();
      } catch {
        /* already stopped */
      }
      source.disconnect();
      master.disconnect();
    },
  };
}

// ── runtime controller (browser only) ─────────────────────────────────────
let engine: AmbienceEngine | null = null;
let building: Promise<AmbienceEngine> | null = null;
let level = 0.4;
let active = false;
let sparkleTimer = 0;
let disposeTimer = 0;
let hiddenTimer = 0;

/** Your file if there is one, otherwise the built-in forest. Built once, on first use. */
function ensureEngine(ctx: AudioContext): Promise<AmbienceEngine> {
  if (engine) return Promise.resolve(engine);
  building ??= (async () => {
    const file = await loadAudioBuffer(ctx, CUSTOM_AMBIENCE_URL);
    const built = file ? buildFileAmbience(ctx, ctx.destination, file) : buildAmbience(ctx, ctx.destination);
    engine = built;
    building = null;
    return built;
  })();
  return building;
}

function queueSparkle() {
  window.clearTimeout(sparkleTimer);
  sparkleTimer = window.setTimeout(
    () => {
      if (!active || !engine) return;
      if (!document.hidden) engine.sparkle();
      queueSparkle();
    },
    12000 + Math.random() * 16000,
  );
}

/** Fade the ambience in. Call from a click or tap (browsers block audio otherwise). */
export function startAmbience(initialLevel: number) {
  const ctx = getAudioContext();
  if (!ctx) return;
  level = initialLevel;
  active = true;
  window.clearTimeout(disposeTimer);
  window.clearTimeout(hiddenTimer);
  const begin = async () => {
    const built = await ensureEngine(ctx);
    if (!active) {
      // switched off again while the file was loading
      if (engine === built) {
        built.dispose();
        engine = null;
      }
      return;
    }
    built.setLevel(level, FADE_IN);
    queueSparkle();
  };
  if (ctx.state === "running") void begin();
  else void ctx.resume().then(begin, () => {});
}

/** Fade out, then stop and release every node. */
export function stopAmbience() {
  active = false;
  window.clearTimeout(sparkleTimer);
  window.clearTimeout(hiddenTimer);
  const current = engine;
  if (!current) return;
  current.fadeOut(FADE_OUT);
  window.clearTimeout(disposeTimer);
  disposeTimer = window.setTimeout(() => {
    if (engine === current && !active) {
      current.dispose();
      engine = null;
    }
  }, FADE_OUT * 1000 + 300);
}

export function setAmbienceLevel(next: number) {
  level = next;
  if (active) engine?.setLevel(next);
}

/** Quietly step aside while the tab is hidden, and come back when it is shown again. */
export function setAmbienceVisible(visible: boolean) {
  if (!engine || !active) return;
  window.clearTimeout(hiddenTimer);
  if (visible) {
    const ctx = getAudioContext();
    const back = () => active && engine?.setLevel(level, 1.5);
    if (ctx && ctx.state !== "running") void ctx.resume().then(back, () => {});
    else back();
  } else {
    engine.fadeOut(0.4);
    hiddenTimer = window.setTimeout(() => void getAudioContext()?.suspend().catch(() => {}), 600);
  }
}