import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import type { Environment } from "@/lib/forest-scenes";
import { chapterProgress, journeyProgress } from "@/lib/journey";

/**
 * Sky choreography that lives inside the shared forest scene:
 *   D3 travelling clouds (day, always drifting very slowly, parallax with --journey)
 *   D2 paper plane (day, flies when About arrives, flies back when you leave)
 *   N1 wandering shooting star (night, plays when Projects arrives, reverses when you leave)
 *   N2 constellation (night, scrubbed by scroll inside About, so it reverses naturally)
 *   N3 fireflies (night) and D5 dandelion seeds (day) while the Academic Journey is on screen
 *   D1 travelling sunlight (day, sweeps across with the journey)
 * Every moving part is transform/opacity only. Each event is one 0–1 value (p),
 * so the path, rotation and fade stay in sync and reverse together.
 */

const SAMPLES = 36;
const T = Array.from({ length: SAMPLES }, (_, i) => i / (SAMPLES - 1));
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// Heading of the path in screen terms (vw and vh are not the same size: ~16:9).
function headings(xs: number[], ys: number[]) {
  return xs.map((_, i) => {
    const a = Math.max(0, i - 1);
    const b = Math.min(xs.length - 1, i + 1);
    return (Math.atan2((ys[b] - ys[a]) * 0.56, xs[b] - xs[a]) * 180) / Math.PI;
  });
}

// Paper plane: enters left, rises, dips, rises again, leaves right.
const PLANE_X = T.map((t) => -8 + 116 * t);
const PLANE_Y = T.map((t) => 30 - 18 * t + 8 * Math.sin(t * Math.PI * 2.2));
const PLANE_A = headings(PLANE_X, PLANE_Y);
const PLANE_BANK = PLANE_A.map((_, i) => {
  const a = PLANE_A[Math.max(0, i - 1)];
  const b = PLANE_A[Math.min(SAMPLES - 1, i + 1)];
  return clamp((b - a) * 2.2, -35, 35);
});

// Shooting star: enters left, arcs right, curves back toward the left and sinks to the ridge.
const STAR_X = T.map((t) => -6 + 58 * Math.sin(t * Math.PI * 0.95));
const STAR_Y = T.map((t) => 10 + 36 * Math.pow(t, 1.3)); // stops above the tree line
const STAR_A = headings(STAR_X, STAR_Y);

/** Asks Fluppy to glance somewhere (x, y as 0–1 of the screen) and then return to the cursor. */
function lookAt(x: number, y: number, ms = 2500) {
  window.dispatchEvent(new CustomEvent("portfolio:look", { detail: { x, y, ms } }));
}

function useChapterId() {
  const [id, setId] = useState("home");
  useEffect(() => {
    setId(document.body.dataset.activeChapter ?? "home");
    const onChapter = (event: Event) => {
      const next = (event as CustomEvent<{ chapterId?: string }>).detail?.chapterId;
      if (next) setId(next);
    };
    window.addEventListener("portfolio:chapter", onChapter);
    return () => window.removeEventListener("portfolio:chapter", onChapter);
  }, []);
  return id;
}

/** One 0–1 value that plays forward while `active` and runs back when it stops. */
function useEvent(active: boolean, seconds: number, ease: "linear" | number[]) {
  const p = useMotionValue(0);
  useEffect(() => {
    const controls = animate(
      p,
      active ? 1 : 0,
      active
        ? { duration: seconds, ease: ease as never, delay: 0.7 }
        : { duration: 1.2, ease: "easeOut" },
    );
    return () => controls.stop();
  }, [active, seconds, ease, p]);
  return p;
}

function PaperPlane({ active }: { active: boolean }) {
  const p = useEvent(active, 14, "linear");
  const x = useTransform(p, T, PLANE_X.map((v) => `${v}vw`));
  const y = useTransform(p, T, PLANE_Y.map((v) => `${v}vh`));
  const rotate = useTransform(p, T, PLANE_A);
  const rotateX = useTransform(p, T, PLANE_BANK);
  const opacity = useTransform(p, [0, 0.04, 0.94, 1], [0, 1, 1, 0]);
  return (
    <motion.svg
      aria-hidden
      className="sky-plane"
      viewBox="0 0 48 28"
      style={{ x, y, rotate, rotateX, opacity, transformPerspective: 400 }}
    >
      <path d="M2 14 L46 2 L30 26 L24 16 Z" fill="#ffffff" stroke="#4f678c" strokeWidth="1" strokeLinejoin="round" />
      <path d="M24 16 L46 2 L28 18 Z" fill="#d9e2ee" />
      <path d="M24 16 L30 26 L27 17 Z" fill="#b8c6d8" />
    </motion.svg>
  );
}

function WanderingStar({ active }: { active: boolean }) {
  const p = useEvent(active, 11, [0.3, 0.1, 0.4, 1]);
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => lookAt(0.2, 0.2, 2600), 1500);
    return () => window.clearTimeout(timer);
  }, [active]);
  const x = useTransform(p, T, STAR_X.map((v) => `${v}vw`));
  const y = useTransform(p, T, STAR_Y.map((v) => `${v}vh`));
  const rotate = useTransform(p, T, STAR_A);
  const opacity = useTransform(p, [0, 0.06, 0.82, 1], [0, 1, 1, 0]);
  return (
    <motion.div aria-hidden className="sky-star" style={{ x, y, rotate, opacity }}>
      <span className="sky-star__tail" />
      <span className="sky-star__head" />
    </motion.div>
  );
}

// ── N2 constellation ────────────────────────────────────────────────────────
const NODES = [
  { x: 58, y: 40 },
  { x: 66, y: 26 },
  { x: 75, y: 34 },
  { x: 70, y: 46 },
  { x: 83, y: 24 },
  { x: 88, y: 38 },
  { x: 91, y: 29 },
];
const EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [0, 3],
  [1, 4],
  [2, 5],
  [4, 5],
  [5, 6],
  [4, 6],
];
const unit = (v: number) => clamp(v, 0, 1);

function useGate(active: boolean) {
  const gate = useMotionValue(0);
  useEffect(() => {
    const controls = animate(gate, active ? 1 : 0, { duration: 0.8 });
    return () => controls.stop();
  }, [active, gate]);
  return gate;
}

type Mv = ReturnType<typeof useMotionValue<number>>;

function ConstellationStar({ i, build, fade, gate }: { i: number; build: Mv; fade: Mv; gate: Mv }) {
  const glow = useTransform(() => unit((build.get() - i * 0.1) / 0.25) * fade.get());
  const opacity = useTransform(() => gate.get() * (0.35 + 0.65 * glow.get()));
  const scale = useTransform(glow, [0, 1], [1, 1.9]);
  return (
    <motion.span
      className="sky-constellation__star"
      style={{ left: `${NODES[i].x}%`, top: `${NODES[i].y}%`, opacity, scale }}
    />
  );
}

function ConstellationLine({ j, build, fade, gate }: { j: number; build: Mv; fade: Mv; gate: Mv }) {
  const [a, b] = EDGES[j];
  const opacity = useTransform(
    () => gate.get() * unit((build.get() - (0.45 + j * 0.06)) / 0.15) * fade.get() * 0.85,
  );
  return (
    <motion.line
      x1={NODES[a].x}
      y1={NODES[a].y}
      x2={NODES[b].x}
      y2={NODES[b].y}
      style={{ opacity }}
    />
  );
}

function Constellation({ active }: { active: boolean }) {
  const gate = useGate(active);
  const build = useTransform(chapterProgress, [0.12, 0.5], [0, 1]);
  const fade = useTransform(chapterProgress, [0.8, 0.95], [1, 0]);
  const looked = useRef(false);
  useEffect(() => {
    if (!active) looked.current = false;
  }, [active]);
  useMotionValueEvent(chapterProgress, "change", (value) => {
    if (!active) return;
    if (value >= 0.22 && !looked.current) {
      looked.current = true;
      lookAt(0.72, 0.04, 3200);
    } else if (value < 0.15) {
      looked.current = false;
    }
  });
  return (
    <div aria-hidden className="sky-constellation">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {EDGES.map((_, j) => (
          <ConstellationLine key={j} j={j} build={build} fade={fade} gate={gate} />
        ))}
      </svg>
      {NODES.map((_, i) => (
        <ConstellationStar key={i} i={i} build={build} fade={fade} gate={gate} />
      ))}
    </div>
  );
}

// ── N3 fireflies and D5 dandelion seeds (CSS-only motion, no JS loop) ───────
const FIREFLIES = [
  { l: 10, t: 82, dx: 18, dy: -10, d: 12, s: 0 },
  { l: 26, t: 88, dx: 30, dy: -14, d: 15, s: 2 },
  { l: 44, t: 80, dx: -22, dy: -9, d: 13, s: 5 },
  { l: 60, t: 90, dx: 20, dy: -16, d: 12, s: 1 },
  { l: 78, t: 79, dx: -26, dy: -8, d: 16, s: 4 },
  { l: 90, t: 86, dx: -20, dy: -12, d: 14, s: 7 },
  { l: 36, t: 76, dx: 16, dy: -6, d: 17, s: 8 },
  { l: 68, t: 78, dx: 14, dy: -10, d: 13, s: 6 },
  // The wanderer: crosses the middle of the screen once per cycle.
  { l: 16, t: 77, dx: 60, dy: -8, d: 22, s: 3 },
];

const SEEDS = [
  { t: 28, sx: 90, sy: -8, d: 16, s: 0.5, size: 88 },
  { t: 44, sx: 80, sy: 6, d: 19, s: 3, size: 74 },
  { t: 20, sx: 70, sy: 10, d: 17, s: 6, size: 80 },
  { t: 36, sx: 85, sy: -4, d: 18, s: 8, size: 70 },
  { t: 52, sx: 75, sy: 8, d: 20, s: 11, size: 76 },
  // One seed travels much farther than the rest.
  { t: 50, sx: 140, sy: -16, d: 30, s: 9, size: 96 },
];

function useSmallScreen() {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setSmall(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return small;
}

function Fireflies({ active, few = false }: { active: boolean; few?: boolean }) {
  const small = useSmallScreen();
  useEffect(() => {
    if (!active) return;
    const timer = window.setTimeout(() => lookAt(0.5, 0.75, 2200), 2000);
    return () => window.clearTimeout(timer);
  }, [active]);
  return (
    <div aria-hidden className="sky-fireflies" data-active={active} data-few={few}>
      {FIREFLIES.slice(0, small ? 6 : FIREFLIES.length).map((f, i) => (
        <span
          key={i}
          className="sky-firefly"
          style={
            {
              left: `${f.l}vw`,
              top: `${f.t}vh`,
              "--dx": `${f.dx}vw`,
              "--dy": `${f.dy}vh`,
              animationDuration: `${f.d}s`,
              animationDelay: `${f.s}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function DandelionSeeds() {
  const small = useSmallScreen();
  return (
    <div aria-hidden className="sky-seeds">
      {SEEDS.slice(0, small ? 3 : SEEDS.length).map((seed, i) => (
        <svg
          key={i}
          className="sky-seed"
          viewBox="0 0 40 40"
          style={
            {
              top: `${seed.t}vh`,
              width: seed.size,
              "--sx": `${seed.sx}vw`,
              "--sy": `${seed.sy}vh`,
              animationDuration: `${seed.d}s`,
              animationDelay: `${seed.s}s`,
            } as React.CSSProperties
          }
        >
          <g stroke="rgba(30,60,110,0.75)" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M20 38 L20 20" />
            <path d="M20 20 L8 8 M20 20 L14 5 M20 20 L20 3 M20 20 L26 5 M20 20 L32 8" />
          </g>
          <g stroke="#fff" strokeWidth="1.4" strokeLinecap="round" fill="none">
            <path d="M20 38 L20 20" />
            <path d="M20 20 L8 8 M20 20 L14 5 M20 20 L20 3 M20 20 L26 5 M20 20 L32 8" />
          </g>
          <g fill="#fff">
            <circle cx="8" cy="8" r="2.2" />
            <circle cx="14" cy="5" r="2.2" />
            <circle cx="20" cy="3" r="2.2" />
            <circle cx="26" cy="5" r="2.2" />
            <circle cx="32" cy="8" r="2.2" />
          </g>
        </svg>
      ))}
    </div>
  );
}

// ── U1 the van joins the journey (lights, dust and speed cues in the artwork's own space) ──
const DUST = [
  { l: 87, t: 82, d: 0 },
  { l: 88.5, t: 84, d: 0.6 },
  { l: 87.5, t: 81, d: 1.2 },
  { l: 89, t: 85, d: 1.8 },
  { l: 86.5, t: 83, d: 2.3 },
];
const STREAKS = [
  { t: 86, d: 0, s: 3.4, extra: false },
  { t: 90, d: 1.2, s: 4.1, extra: false },
  { t: 94, d: 2.2, s: 3.7, extra: true },
  { t: 97, d: 0.6, s: 4.4, extra: true },
];

function VanJourney() {
  const [running, setRunning] = useState(false);
  const update = (value: number) =>
    setRunning((previous) => {
      const next = value > 0.05 && value < 0.68;
      return previous === next ? previous : next;
    });
  useEffect(() => update(journeyProgress.get()), []);
  useMotionValueEvent(journeyProgress, "change", update);
  return (
    <div aria-hidden className="van-rig" data-running={running}>
      <div className="van-anchor">
        <span className="van-halo" />
        <span className="van-beam van-beam--l" />
        <span className="van-beam van-beam--r" />
        <span className="van-lamp van-lamp--l" />
        <span className="van-lamp van-lamp--r" />
        <div className="van-fx">
          {DUST.map((dust, i) => (
            <span
              key={i}
              className="van-dust"
              style={{ left: `${dust.l}%`, top: `${dust.t}%`, animationDelay: `${dust.d}s` }}
            />
          ))}
          {STREAKS.map((streak, i) => (
            <span
              key={i}
              className={`van-streak${streak.extra ? " van-streak--extra" : ""}`}
              style={{
                top: `${streak.t}%`,
                animationDelay: `${streak.d}s`,
                animationDuration: `${streak.s}s`,
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Fluppy notices when the daylight turns to dusk (either direction). */
function DuskWatcher() {
  const past = useRef<boolean | null>(null);
  useMotionValueEvent(journeyProgress, "change", (value) => {
    const now = value >= 0.55;
    if (past.current !== null && past.current !== now) lookAt(0.5, 0.08, 2800);
    past.current = now;
  });
  return null;
}

/** Add ?fx=debug to the address to see which chapter, scene and progress the effects are reading. */
function DebugHud({ environment }: { environment: Environment }) {
  const chapter = useChapterId();
  const [value, setValue] = useState({ journey: 0, chapter: 0 });
  useMotionValueEvent(journeyProgress, "change", (journey) =>
    setValue((previous) => ({ ...previous, journey })),
  );
  useMotionValueEvent(chapterProgress, "change", (inner) =>
    setValue((previous) => ({ ...previous, chapter: inner })),
  );
  return createPortal(
    <div className="sky-debug">
      {environment} · {chapter} · journey {value.journey.toFixed(2)} · in-chapter{" "}
      {value.chapter.toFixed(2)}
    </div>,
    document.body,
  );
}

export function SkyEvents({ environment }: { environment: Environment }) {
  const reduced = useReducedMotion();
  const chapter = useChapterId();
  const [debug, setDebug] = useState(false);
  useEffect(() => {
    setDebug(new URLSearchParams(window.location.search).get("fx") === "debug");
  }, []);
  const journeyChapter = chapter === "education" || chapter === "journey";
  return (
    <>
      {debug && <DebugHud environment={environment} />}
      <div aria-hidden className="sky-sunlight" />
      <div aria-hidden className="sky-golden" />
      <div aria-hidden className="sky-twilight" />
      <VanJourney />
      {!reduced && environment === "day" && <DuskWatcher />}
      <div aria-hidden className="sky-clouds">
        <div className="sky-clouds__layer sky-clouds__layer--far" />
        <div className="sky-clouds__layer sky-clouds__layer--near" />
      </div>
      {!reduced && environment === "day" && <PaperPlane active={chapter === "about"} />}
      {!reduced && environment === "night" && <WanderingStar active={chapter === "projects"} />}
      {!reduced && environment === "night" && <Constellation active={chapter === "about"} />}
      {!reduced && environment === "night" && <Fireflies active={journeyChapter || chapter === "contact"} few={!journeyChapter} />}
      {!reduced && environment === "day" && journeyChapter && <DandelionSeeds />}
    </>
  );
}