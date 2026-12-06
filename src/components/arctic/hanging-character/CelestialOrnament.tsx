import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type HTMLAttributes, type RefObject } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { journeyProgress } from "@/lib/journey";
import type { Environment } from "@/lib/forest-scenes";
import { getWind, onWindGust, windNoise } from "./WindController";
import { ringChime } from "./windChime";

/**
 * The hanging ornament: a pearl-and-gold crescent moon by day that gradually becomes a warm
 * brass lantern as the scenery turns to night.
 *
 * ONE rig, never two objects: the crescent shrinks into the lantern's core and ignites as its
 * flame while the frame, glass and base grow around it. There is no cross-fade. Everything is
 * a pure function of one number, `dusk` (0 = day, 1 = night), so it runs backwards exactly the
 * same way. `dusk` comes from the site's own scroll clock (journeyProgress) with the same
 * constants as the CSS `--dusk` in styles.css, so it stays in step with the background.
 *
 * Built from a few dozen small procedural meshes (no model files). The render loop is one
 * useFrame that writes straight to Three objects and one DOM transform: no React re-renders.
 */

// ── Day/night: mirrors `.forest-scenes { --dusk: clamp((journey - 0.5) / 0.28) }` in styles.css ──
const DUSK_START = 0.5;
const DUSK_SPAN = 0.28;
/** How quickly the ornament follows the background (per second). Only removes jumps. */
const DUSK_FOLLOW = 7;

export function duskFor(environment: Environment, journey: number) {
  if (environment === "night") return 1;
  return Math.min(1, Math.max(0, (journey - DUSK_START) / DUSK_SPAN));
}

// ── Layout (px at scale 1). The nail sits where the old rope's nail was. ──
const PPU = 200; // pixels per world unit
// Wide on the left so a strong gust can never push the ornament against the canvas edge.
const CANVAS_W = 720;
const NAIL_X = 540; // nail position from the canvas's left edge
const CANVAS_H = 660;
const NAIL_FROM_RIGHT = 98;
const HIT_W_DAY = 170;
const HIT_W_NIGHT = 112;
const HIT_H = 270;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const lerp = THREE.MathUtils.lerp;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ────────────────────────────────────────────────────────────────────────────
// Rig construction
// ────────────────────────────────────────────────────────────────────────────

function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,226,150,1)");
  grad.addColorStop(0.25, "rgba(255,186,80,0.6)");
  grad.addColorStop(0.55, "rgba(255,150,40,0.16)");
  grad.addColorStop(1, "rgba(255,140,40,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sparkleTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const halo = g.createRadialGradient(32, 32, 0, 32, 32, 12);
  halo.addColorStop(0, "rgba(255,255,255,0.9)");
  halo.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, 64, 64);
  g.globalCompositeOperation = "lighter";
  for (const [w, h] of [
    [60, 3],
    [3, 60],
  ]) {
    const arm = g.createLinearGradient(32 - w / 2, 32 - h / 2, 32 + w / 2, 32 + h / 2);
    arm.addColorStop(0, "rgba(255,255,255,0)");
    arm.addColorStop(0.5, "rgba(255,255,255,0.95)");
    arm.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = arm;
    g.fillRect(32 - w / 2, 32 - h / 2, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function starGeometry(outer: number, inner: number, depth: number) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? inner : outer;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: depth * 0.28,
    bevelThickness: depth * 0.28,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.translate(0, -outer, -depth / 2); // top point at y = 0, centred in depth
  return geo;
}

/** Thin rod between two points (a lantern post). Unit cylinder moved and scaled in place. */
function rodBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const len = a.distanceTo(b);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6, 1), material);
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return mesh;
}

// Crescent proportions (outer circle R, inner circle r, centres d apart).
const MOON_R = 0.5;
const MOON_r = 0.43;
const MOON_D = 0.19;
const MOON_TILT = 0.54; // opening faces up-right
const MOON_CENTRE = new THREE.Vector2(0.129, -0.573); // relative to the bail ring's top (the moon hangs from its bottom, y = -0.09)
const LANTERN_BOTTOM = -1.03;
const MOON_BOTTOM = -1.056;
const FLAME_Y = -0.56;
const CHAIN_LINKS = 34;
/** Height of the little star-and-crystal header between the chain and the ring. */
const HEADER = 0.34;

function crescentShape() {
  const x = (MOON_D * MOON_D + MOON_R * MOON_R - MOON_r * MOON_r) / (2 * MOON_D);
  const y = Math.sqrt(MOON_R * MOON_R - x * x);
  const alpha = Math.atan2(y, x);
  const beta = Math.atan2(y, x - MOON_D);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, MOON_R, alpha, Math.PI * 2 - alpha, false);
  shape.absarc(MOON_D, 0, MOON_r, Math.PI * 2 - beta, beta, true);
  return shape;
}

type Dangler = {
  group: THREE.Group;
  length: number;
  /** Where it hangs from in the moon state, and in the lantern state. */
  moonAt: THREE.Vector2;
  phase: number;
  omega: number;
  theta: number;
  vel: number;
};

function buildRig() {
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };

  // ── Materials ──
  const pearl = track(
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.14,
      iridescence: 0.55,
      iridescenceIOR: 1.3,
      sheen: 0.8,
      sheenColor: new THREE.Color("#dfe9ff"),
      emissive: new THREE.Color("#fff3d8"),
      emissiveIntensity: 0.04,
    }),
  );
  const gold = track(new THREE.MeshStandardMaterial({ color: "#dcb86f", metalness: 1, roughness: 0.27 }));
  const brass = track(new THREE.MeshStandardMaterial({ color: "#6f5224", metalness: 0.88, roughness: 0.46 }));
  const crystal = track(
    new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.06,
      metalness: 0,
      clearcoat: 1,
      transparent: true,
      opacity: 0.62,
      emissive: new THREE.Color("#cfe4ff"),
      emissiveIntensity: 0.08,
    }),
  );
  const glass = track(
    new THREE.MeshPhysicalMaterial({
      color: "#ffc874",
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      emissive: new THREE.Color("#ff9a2e"),
      emissiveIntensity: 0,
    }),
  );
  const coreMat = track(new THREE.MeshBasicMaterial({ color: "#fff4cc", toneMapped: false, transparent: true }));
  const glowMap = track(glowTexture());
  const glowMat = track(
    new THREE.SpriteMaterial({
      map: glowMap,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    }),
  );
  const sparkMap = track(sparkleTexture());
  const lit = [pearl, gold, brass, crystal]; // materials whose reflections dim at night

  // ── Root: origin is the nail (top centre). Chain + hanging body live under it. ──
  const root = new THREE.Group();
  const hang = new THREE.Group(); // origin = bail ring top; rotation.z = body angle
  root.add(hang);

  // Chain: instanced links following a gentle curve from the nail to the ring.
  const linkGeo = track(new THREE.TorusGeometry(0.02, 0.0048, 6, 12));
  linkGeo.scale(1, 1.7, 1);
  const chain = new THREE.InstancedMesh(linkGeo, gold, CHAIN_LINKS);
  chain.frustumCulled = false;
  root.add(chain);

  // Bail ring, common to both forms.
  const bail = new THREE.Mesh(track(new THREE.TorusGeometry(0.045, 0.009, 8, 20)), gold);
  bail.position.y = -0.045;
  hang.add(bail);

  // ── Crescent moon ──
  const crescent = new THREE.Group();
  hang.add(crescent);
  const shape = crescentShape();
  const moonGeo = track(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.035,
      bevelSegments: 6,
      curveSegments: 48,
    }),
  );
  moonGeo.translate(0, 0, -0.015);
  // Pearl: a soft, slow drift from cool lavender-white to warm cream across the crescent,
  // darker toward the rim so the dome reads as round.
  {
    const pos = moonGeo.getAttribute("position");
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const drift = clamp((x + y * 0.6 + 0.5) / 1.1, 0, 1);
      col.setHSL(lerp(0.62, 0.08, drift), lerp(0.5, 0.55, drift), lerp(0.84, 0.9, drift) - 0.07 * clamp(1 - z / 0.05, 0, 1));
      colors.set([col.r, col.g, col.b], i * 3);
    }
    moonGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  }
  crescent.add(new THREE.Mesh(moonGeo, pearl));
  // Gold rim: a fine tube along the outline.
  const raw = shape.getPoints(96);
  const outline = raw.map((p, i) => {
    // The outline runs counter-clockwise, so (dy, -dx) points outward; push it onto the bevelled edge.
    const prev = raw[(i + raw.length - 1) % raw.length];
    const next = raw[(i + 1) % raw.length];
    const nx = next.y - prev.y;
    const ny = -(next.x - prev.x);
    const len = Math.hypot(nx, ny) || 1;
    return new THREE.Vector3(p.x + (nx / len) * 0.034, p.y + (ny / len) * 0.034, 0.0);
  });
  const rimGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline, true), 240, 0.011, 6, true));
  crescent.add(new THREE.Mesh(rimGeo, gold));
  const rimBack = new THREE.Mesh(rimGeo, gold);
  rimBack.position.z = 0.0;
  crescent.add(rimBack);
  // Filigree: two fine golden curls that follow the real width of the crescent body.
  const innerEdge = (a: number) =>
    MOON_D * Math.cos(a) + Math.sqrt(MOON_r * MOON_r - MOON_D * MOON_D * Math.sin(a) ** 2);
  for (const [share, wobble, phase] of [
    [0.5, 0.16, 0],
    [0.24, 0.12, 1.7],
  ] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const a = lerp(1.65, 4.63, i / 80);
      const inner = innerEdge(a);
      const width = MOON_R - inner;
      const r = inner + width * (share + wobble * Math.sin(a * 6 + phase));
      pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.053));
    }
    const geo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.0042, 5, false));
    crescent.add(new THREE.Mesh(geo, gold));
  }
  // Scrollwork: small spirals and beads along the body, like the concept's engraved curls.
  const spiralPts = (cx: number, cy: number, turns: number, radius: number, flip: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const a = flip * u * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * radius * (1 - u * 0.85), cy + Math.sin(a) * radius * (1 - u * 0.85), 0.053));
    }
    return pts;
  };
  const beadGeo = track(new THREE.SphereGeometry(0.0085, 8, 6));
  const tinyStarGeo = track(starGeometry(0.022, 0.0095, 0.006));
  [2.15, 2.75, 3.3, 3.85, 4.3].forEach((a, k) => {
    const inner = innerEdge(a);
    const width = MOON_R - inner;
    const r = inner + width * (k % 2 ? 0.7 : 0.35);
    const cx = Math.cos(a) * r;
    const cy = Math.sin(a) * r;
    const radius = Math.min(0.035, width * 0.14);
    const curl = track(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts(cx, cy, 1.4, radius, k % 2 ? 1 : -1)), 60, 0.0038, 5, false),
    );
    crescent.add(new THREE.Mesh(curl, gold));
    const bead = new THREE.Mesh(beadGeo, gold);
    bead.position.set(Math.cos(a + 0.12) * (inner + width * 0.5), Math.sin(a + 0.12) * (inner + width * 0.5), 0.056);
    crescent.add(bead);
  });
  for (const a of [2.5, 3.6]) {
    const inner = innerEdge(a);
    const r = inner + (MOON_R - inner) * 0.52;
    const st = new THREE.Mesh(tinyStarGeo, gold);
    st.position.set(Math.cos(a) * r, Math.sin(a) * r + 0.022, 0.054);
    crescent.add(st);
  }
  // Daylight shimmer: a few tiny sparkles that glint one after another.
  const sparkles: { sprite: THREE.Sprite; phase: number; mat: THREE.SpriteMaterial }[] = [];
  for (const [px, py, size, phase] of [
    [-0.3, 0.22, 0.12, 0],
    [-0.36, -0.12, 0.09, 2.1],
    [-0.12, -0.38, 0.1, 4.2],
  ] as const) {
    const mat = track(
      new THREE.SpriteMaterial({
        map: sparkMap,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
        color: "#fff6dc",
      }),
    );
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(px, py, 0.07);
    sprite.scale.setScalar(size);
    crescent.add(sprite);
    sparkles.push({ sprite, phase, mat });
  }

  // ── Lantern ──
  const lantern = new THREE.Group();
  hang.add(lantern);

  const cap = new THREE.Group();
  cap.position.y = -0.31;
  const capGeo = track(
    new THREE.LatheGeometry(
      [
        [0.0, 0.21],
        [0.045, 0.19],
        [0.11, 0.12],
        [0.2, 0.05],
        [0.275, 0.0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      6,
    ),
  );
  cap.add(new THREE.Mesh(capGeo, brass));
  const trimGeo = track(new THREE.CylinderGeometry(0.278, 0.268, 0.03, 6));
  const trim = new THREE.Mesh(trimGeo, gold);
  trim.position.y = -0.012;
  cap.add(trim);
  lantern.add(cap);

  const body = new THREE.Group(); // pivot at the top of the glass; grows downward
  body.position.y = -0.33;
  lantern.add(body);
  const BODY_H = 0.5;
  const TOP_R = 0.265;
  const BOT_R = 0.205;
  const glassPanel = new THREE.Mesh(track(new THREE.CylinderGeometry(TOP_R, BOT_R, BODY_H, 6, 1, true)), glass);
  glassPanel.position.y = -BODY_H / 2;
  glassPanel.renderOrder = 2;
  body.add(glassPanel);
  const postMat = brass;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const top = new THREE.Vector3(Math.sin(a) * TOP_R, 0, Math.cos(a) * TOP_R);
    const bottom = new THREE.Vector3(Math.sin(a) * BOT_R, -BODY_H, Math.cos(a) * BOT_R);
    body.add(rodBetween(top, bottom, 0.013, postMat));
  }
  const collarTop = new THREE.Mesh(track(new THREE.CylinderGeometry(TOP_R + 0.012, TOP_R + 0.012, 0.03, 6)), gold);
  collarTop.position.y = -0.005;
  body.add(collarTop);
  const collarBottom = new THREE.Mesh(track(new THREE.CylinderGeometry(BOT_R + 0.012, BOT_R + 0.012, 0.03, 6)), gold);
  collarBottom.position.y = -BODY_H + 0.005;
  body.add(collarBottom);

  const base = new THREE.Group();
  const baseGeo = track(
    new THREE.LatheGeometry(
      [
        [0.0, -0.22],
        [0.03, -0.2],
        [0.07, -0.14],
        [0.1, -0.1],
        [0.2, -0.0],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      6,
    ),
  );
  base.add(new THREE.Mesh(baseGeo, brass));
  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.024, 10, 8)), gold);
  finial.position.y = -0.235;
  base.add(finial);
  lantern.add(base);

  // Little gold stars on the cap, one on each face, as in the concept.
  const capStarGeo = track(starGeometry(0.042, 0.018, 0.012));
  const _x = new THREE.Vector3();
  const _y = new THREE.Vector3();
  const _z = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 6; i++) {
    const th = ((i + 0.5) * Math.PI) / 3;
    _z.set(Math.sin(th) * 0.86, 0.5, Math.cos(th) * 0.86).normalize();
    _x.crossVectors(up, _z).normalize();
    _y.crossVectors(_z, _x);
    const star = new THREE.Mesh(capStarGeo, gold);
    star.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    star.position.set(Math.sin(th) * 0.172, 0.062, Math.cos(th) * 0.172).addScaledVector(_y, 0.036);
    cap.add(star);
  }

  // Fretwork: gold arches along the top and bottom of every glass face.
  const archGeo = track(new THREE.TorusGeometry(0.045, 0.0048, 6, 12, Math.PI));
  const arches = new THREE.InstancedMesh(archGeo, gold, 24);
  const dummy = new THREE.Object3D();
  const flip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
  let n = 0;
  for (let i = 0; i < 6; i++) {
    const th = ((i + 0.5) * Math.PI) / 3;
    const out = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
    const tangent = new THREE.Vector3(Math.cos(th), 0, -Math.sin(th));
    const basisQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(tangent, up, out));
    for (const [yy, bottom] of [
      [-0.07, false],
      [-BODY_H + 0.07, true],
    ] as const) {
      const radius = lerp(TOP_R, BOT_R, -yy / BODY_H) * 0.866 + 0.004;
      for (const dx of [-0.052, 0.052]) {
        dummy.position.copy(out).multiplyScalar(radius).addScaledVector(tangent, dx);
        dummy.position.y = yy;
        dummy.quaternion.copy(basisQ);
        if (bottom) dummy.quaternion.multiply(flip);
        dummy.updateMatrix();
        arches.setMatrixAt(n++, dummy.matrix);
      }
    }
  }
  body.add(arches);

  // Flame: a soft glow, a small star core and a real light so the brass is lit from inside.
  const flame = new THREE.Group();
  flame.position.y = FLAME_Y;
  lantern.add(flame);
  const glow = new THREE.Sprite(glowMat);
  glow.scale.setScalar(0.95);
  glow.renderOrder = 3;
  flame.add(glow);
  const coreGeo = track(starGeometry(0.11, 0.048, 0.04));
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.renderOrder = 4;
  core.position.y = 0.11; // centre the star on the flame point
  flame.add(core);
  const flameLight = new THREE.PointLight("#ffb862", 0, 1.6, 2);
  flame.add(flameLight);

  // ── Dangling stars (and one crystal) ──
  const starGeo = track(starGeometry(0.085, 0.037, 0.026));
  const crystalGeo = track(new THREE.OctahedronGeometry(0.045));
  crystalGeo.scale(0.8, 1.7, 0.8);
  const hangerGeo = track(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 5, 1));
  const ringGeo = track(new THREE.TorusGeometry(0.014, 0.004, 5, 10));

  const chainPiece = (length: number) => {
    const m = new THREE.Mesh(hangerGeo, gold);
    m.scale.y = length;
    m.position.y = -length / 2;
    return m;
  };
  const makeStar = () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(starGeo, gold));
    const ring = new THREE.Mesh(ringGeo, gold);
    ring.position.y = 0.012;
    g.add(ring);
    return g;
  };

  // Header between the chain and the ring: a little star (day only) and a crystal.
  const header = new THREE.Group();
  hang.add(header);
  // Hanger wire: runs from the bail ring's top to the top ring the chain hooks into, threading the
  // crystal and star, so the chain is physically continuous with the bail at day and at night.
  const headerWireLen = HEADER - 0.014; // ends at the centre-line of the top ring's lower edge
  const headerWire = new THREE.Mesh(hangerGeo, gold);
  headerWire.scale.y = headerWireLen;
  headerWire.position.y = headerWireLen / 2;
  header.add(headerWire);
  const topRing = new THREE.Mesh(ringGeo, gold);
  topRing.position.y = HEADER - 0.004;
  header.add(topRing);
  const headerStar = new THREE.Group();
  headerStar.position.y = HEADER - 0.03;
  headerStar.scale.setScalar(0.75);
  headerStar.add(new THREE.Mesh(starGeo, gold));
  header.add(headerStar);
  const headerGem = new THREE.Mesh(crystalGeo, crystal);
  headerGem.position.y = 0.09;
  header.add(headerGem);

  const danglers: Dangler[] = [];
  type Kind = "star" | "crystal" | "mid";
  const makeDangler = (length: number, moonAt: THREE.Vector2, phase: number, omega: number, kind: Kind) => {
    const group = new THREE.Group();
    group.add(chainPiece(length));
    if (kind === "mid") {
      const star = makeStar();
      star.scale.setScalar(1.2);
      star.position.y = -length;
      group.add(star);
      const tail = chainPiece(0.06);
      tail.position.y = -length - 0.1;
      group.add(tail);
      const gem = new THREE.Mesh(crystalGeo, crystal);
      gem.position.y = -length - 0.16 - 0.07;
      group.add(gem);
    } else if (kind === "crystal") {
      const gem = new THREE.Mesh(crystalGeo, crystal);
      gem.position.y = -length - 0.07;
      group.add(gem);
    } else {
      const star = makeStar();
      star.position.y = -length;
      group.add(star);
    }
    hang.add(group);
    const dangler: Dangler = { group, length, moonAt, phase, omega, theta: 0, vel: 0 };
    danglers.push(dangler);
    return dangler;
  };
  const moonPoint = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return new THREE.Vector2(MOON_CENTRE.x + MOON_R * Math.cos(a), MOON_CENTRE.y + MOON_R * Math.sin(a));
  };
  makeDangler(0.11, moonPoint(206), 0.0, 6.4, "star");
  makeDangler(0.19, moonPoint(230), 1.3, 5.8, "crystal");
  const dMid = makeDangler(0.12, moonPoint(255), 2.3, 5.2, "mid");
  makeDangler(0.21, moonPoint(280), 3.2, 6.1, "crystal");
  makeDangler(0.14, moonPoint(304), 4.1, 7.0, "star");
  dMid.moonAt.y = MOON_BOTTOM;

  // Swag: a fine chain draped between the hanging points (moon only; it gathers away at night).
  const swag = new THREE.Group();
  swag.position.set(0, MOON_BOTTOM, 0);
  hang.add(swag);
  for (let i = 0; i < danglers.length - 1; i++) {
    const p0 = danglers[i].moonAt;
    const p1 = danglers[i + 1].moonAt;
    const mid = new THREE.Vector3((p0.x + p1.x) / 2, (p0.y + p1.y) / 2 - 0.045, 0.01);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(p0.x, p0.y, 0.01),
      mid,
      new THREE.Vector3(p1.x, p1.y, 0.01),
    ]);
    const geo = track(new THREE.TubeGeometry(curve, 16, 0.0046, 4, false));
    geo.translate(0, -MOON_BOTTOM, 0);
    swag.add(new THREE.Mesh(geo, gold));
  }

  // Night glints: a few slow, tiny twinkles around the lantern.
  const nightGlints: { sprite: THREE.Sprite; phase: number; mat: THREE.SpriteMaterial }[] = [];
  for (const [px, py, size, phase] of [
    [-0.34, -0.42, 0.08, 0.5],
    [0.36, -0.3, 0.07, 2.4],
    [0.3, -0.86, 0.075, 4.4],
    [-0.28, -0.9, 0.065, 1.6],
  ] as const) {
    const mat = track(
      new THREE.SpriteMaterial({
        map: sparkMap,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0,
        color: "#ffdfa0",
      }),
    );
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(px, py, 0.1);
    sprite.scale.setScalar(size);
    lantern.add(sprite);
    nightGlints.push({ sprite, phase, mat });
  }

  // ── Light rig ──
  const hemi = new THREE.HemisphereLight("#ffffff", "#c9b99a", 0.5);
  const key = new THREE.DirectionalLight("#fff4e2", 1.5);
  key.position.set(-1.5, 2.2, 3);
  const rim = new THREE.DirectionalLight("#bcd0ff", 0.0);
  rim.position.set(2, 1, -2);
  root.add(hemi, key, rim);

  return {
    root,
    hang,
    chain,
    crescent,
    cap,
    body,
    base,
    flame,
    glow,
    core,
    flameLight,
    danglers,
    dMid,
    sparkles,
    nightGlints,
    swag,
    headerStar,
    mats: { pearl, gold, brass, crystal, glass, glowMat, coreMat },
    lit,
    lights: { hemi, key, rim },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

type Rig = ReturnType<typeof buildRig>;

// ────────────────────────────────────────────────────────────────────────────
// Per-frame update
// ────────────────────────────────────────────────────────────────────────────

type Dynamics = {
  dusk: number;
  a: number; // chain angle (rad, + = swings right)
  aV: number;
  b: number; // body angle (absolute)
  bV: number;
  ext: number; // chain stretch while pulled (world units)
  last: number;
  flickerSeed: number;
};

export type OrnamentDrag = { x: number; y: number; on: boolean };

const CHAIN_OMEGA = 2.4;
const CHAIN_ZETA = 0.12;
const BODY_OMEGA = 5;
const BODY_ZETA = 0.22;

const _p = new THREE.Vector3();
const _t = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _roll = new THREE.Quaternion();
const _axisY = new THREE.Vector3(0, 1, 0);
const _dummy = new THREE.Object3D();
const _warm = new THREE.Color("#ffd98a");
const _pearlColor = new THREE.Color("#ffffff");
const _dayHemiSky = new THREE.Color("#ffffff");
const _nightHemiSky = new THREE.Color("#7f93d8");

function updateRig(
  rig: Rig,
  dyn: Dynamics,
  now: number,
  dtRaw: number,
  duskTarget: number,
  reduced: boolean,
  drag: OrnamentDrag,
  chainLen: number,
  onPose: (x: number, y: number, angle: number, hitW: number) => void,
) {
  const dt = Math.min(dtRaw, 1 / 30);
  const t = now / 1000;

  // Follow the background's day/night progress (instantly when motion is reduced).
  dyn.dusk = reduced ? duskTarget : lerp(dyn.dusk, duskTarget, 1 - Math.exp(-DUSK_FOLLOW * dt));
  if (Math.abs(dyn.dusk - duskTarget) < 0.0005) dyn.dusk = duskTarget;
  const d = dyn.dusk;

  // ── Motion: shared wind → chain pendulum → body swivel → dangling pieces ──
  let a = dyn.a;
  let bodyAcc = 0;
  let aAcc = 0;
  let push = 0;
  let strength = 0;
  if (reduced) {
    dyn.a = dyn.aV = dyn.b = dyn.bV = 0;
    a = 0;
    for (const dg of rig.danglers) dg.theta = dg.vel = 0;
  } else {
    const wind = getWind(now);
    strength = wind.strength;
    push = wind.push + 0.14 * windNoise(t, 0.4) * wind.strength;

    if (drag.on) {
      const target = Math.atan2(drag.x / PPU, chainLen + Math.max(0, drag.y) / PPU);
      dyn.a = lerp(dyn.a, target, 1 - Math.exp(-18 * dt));
      dyn.aV = 0;
      dyn.ext = lerp(dyn.ext, Math.max(0, drag.y) / PPU, 1 - Math.exp(-18 * dt));
    } else {
      aAcc = -CHAIN_OMEGA * CHAIN_OMEGA * Math.sin(dyn.a) - 2 * CHAIN_ZETA * CHAIN_OMEGA * dyn.aV + 0.6 * push;
      dyn.aV += aAcc * dt;
      dyn.a += dyn.aV * dt;
      if (Math.abs(dyn.a) > 0.3) {
        dyn.a = Math.sign(dyn.a) * 0.3;
        dyn.aV *= -0.2;
      }
      dyn.ext = lerp(dyn.ext, 0, 1 - Math.exp(-10 * dt));
    }
    a = dyn.a;

    const bodyTarget = 0.3 * a + 0.08 * push;
    bodyAcc = -BODY_OMEGA * BODY_OMEGA * (dyn.b - bodyTarget) - 2 * BODY_ZETA * BODY_OMEGA * dyn.bV;
    dyn.bV += bodyAcc * dt;
    dyn.b += dyn.bV * dt;
  }
  const L = chainLen + dyn.ext;
  const B = _p.set(L * Math.sin(a), -L * Math.cos(a), 0);
  const bx = B.x;
  const by = B.y;

  rig.hang.position.set(bx, by, 0);
  rig.hang.rotation.z = dyn.b;

  // ── Chain: gentle quadratic curve that bows downwind and trails the swing ──
  const ex = bx - HEADER * Math.sin(dyn.b);
  const ey = by + HEADER * Math.cos(dyn.b);
  const bow = reduced ? 0 : 0.05 * push - 0.04 * dyn.aV;
  const cx = ex / 2 + bow;
  const cy = ey / 2;
  for (let i = 0; i < CHAIN_LINKS; i++) {
    const u = (i + 0.5) / CHAIN_LINKS;
    const iu = 1 - u;
    _dummy.position.set(iu * iu * 0 + 2 * iu * u * cx + u * u * ex, iu * iu * 0 + 2 * iu * u * cy + u * u * ey, 0);
    _t.set(2 * iu * (cx - 0) + 2 * u * (ex - cx), 2 * iu * (cy - 0) + 2 * u * (ey - cy), 0).normalize();
    _q.setFromUnitVectors(_axisY, _t);
    _roll.setFromAxisAngle(_axisY, i % 2 ? Math.PI / 2 : 0);
    _dummy.quaternion.copy(_q).multiply(_roll);
    _dummy.updateMatrix();
    rig.chain.setMatrixAt(i, _dummy.matrix);
  }
  rig.chain.instanceMatrix.needsUpdate = true;

  // ── Transformation stages (all from `d`) ──
  const m = smooth(0.0, 0.55, d); // crescent gathers into the core
  const f1 = smooth(0.12, 0.62, d); // cap and glass frame form
  const f2 = smooth(0.3, 0.8, d); // base and glass
  const c = smooth(0.5, 0.95, d); // the flame lights
  const r = smooth(0.15, 0.65, d); // side stars gather in

  // Crescent: slides to the core, shrinks, turns upright, warms, and is gone as the flame lights.
  const e = m * m * (3 - 2 * m);
  rig.crescent.visible = m < 0.995;
  rig.crescent.position.set(
    lerp(MOON_CENTRE.x, 0, e),
    lerp(MOON_CENTRE.y, FLAME_Y, e),
    0,
  );
  rig.crescent.rotation.z = lerp(MOON_TILT, 0, e);
  rig.crescent.scale.setScalar(Math.max(0.0001, lerp(1, 0.14, e) * (1 - smooth(0.8, 1, m))));
  rig.mats.pearl.color.copy(_pearlColor).lerp(_warm, e);
  rig.mats.pearl.emissiveIntensity = lerp(0.04, 1.0, e);
  rig.mats.pearl.emissive.set("#fff3d8").lerp(_warm, e);

  // Lantern frame.
  const showCap = f1 > 0.002;
  rig.cap.visible = showCap;
  rig.cap.scale.set(0.35 + 0.65 * f1, f1, 0.35 + 0.65 * f1);
  rig.body.visible = showCap;
  rig.body.scale.set(0.45 + 0.55 * f1, Math.max(0.0001, f1), 0.45 + 0.55 * f1);
  rig.base.visible = f2 > 0.002;
  rig.base.scale.setScalar(Math.max(0.0001, f2));
  rig.base.position.y = -0.33 - 0.5 * f1;
  rig.mats.glass.opacity = f2 * (0.07 + 0.11 * c);
  rig.mats.glass.emissiveIntensity = 0.7 * c;

  // Flame, with a soft flicker (calm, never a strobe).
  const flick = reduced
    ? 0.95
    : 1 +
      0.045 * windNoise(t * 1.9, dyn.flickerSeed) +
      0.03 * Math.sin(t * 7.3 + dyn.flickerSeed) * Math.sin(t * 1.3) -
      0.05 * strength * Math.max(0, windNoise(t * 0.8, 9.1));
  const flameOn = c > 0.002;
  rig.flame.visible = flameOn;
  rig.flame.scale.setScalar(0.3 + 0.7 * c);
  rig.mats.glowMat.opacity = c * clamp(flick, 0.7, 1.15) * 0.95;
  rig.glow.scale.setScalar(0.8 * (0.96 + 0.05 * flick));
  rig.flameLight.intensity = 1.5 * c * flick;
  rig.core.rotation.z = reduced ? 0 : 0.05 * Math.sin(t * 0.9);

  // Lights and reflections: bright daylight → dim moonlight, so the lantern is the light source.
  const envLevel = lerp(0.8, 0.22, d);
  for (const mat of rig.lit) mat.envMapIntensity = envLevel;
  rig.lights.key.intensity = lerp(1.0, 0.25, d);
  rig.lights.hemi.intensity = lerp(0.3, 0.2, d);
  rig.lights.hemi.color.copy(_dayHemiSky).lerp(_nightHemiSky, d);
  rig.lights.rim.intensity = 0.4 * d;

  rig.swag.visible = r < 0.995;
  rig.swag.scale.setScalar(Math.max(0.0001, 1 - r));
  rig.headerStar.visible = r < 0.995;
  rig.headerStar.scale.setScalar(Math.max(0.0001, 0.75 * (1 - r)));
  for (const g of rig.nightGlints) {
    const glint = reduced ? 0.4 : Math.max(0, Math.sin(t * 0.7 + g.phase)) ** 12;
    g.mat.opacity = c * glint * 0.75;
    g.sprite.visible = g.mat.opacity > 0.01;
    g.sprite.scale.setScalar(0.055 + 0.04 * glint);
  }

  // Daytime shimmer: tiny glints, one after another. Gone as the moon turns to lantern.
  for (const s of rig.sparkles) {
    const glint = reduced ? 0.35 : Math.max(0, Math.sin(t * 1.15 + s.phase)) ** 10;
    s.mat.opacity = (1 - e) * glint * 0.85;
    s.sprite.visible = s.mat.opacity > 0.01;
    s.sprite.scale.setScalar(0.08 + 0.05 * glint);
  }
  rig.mats.pearl.iridescence = 0.45 + (reduced ? 0.1 : 0.12 * Math.sin(t * 0.6));

  // Dangling pieces: independent little pendulums, driven by the same wind and the body's motion.
  const dMidY = lerp(MOON_BOTTOM, LANTERN_BOTTOM, f2);
  rig.dMid.moonAt.y = dMidY;
  for (const dg of rig.danglers) {
    const isMid = dg === rig.dMid;
    const gather = isMid ? 0 : r;
    const startX = dg.moonAt.x;
    const startY = isMid ? dMidY : dg.moonAt.y;
    dg.group.position.set(isMid ? startX : lerp(startX, 0, gather), lerp(startY, dMidY, gather), 0);
    dg.group.visible = isMid || gather < 0.995;
    const sc = isMid ? 1 : Math.max(0.0001, 1 - gather);
    dg.group.scale.setScalar(sc);
    if (!reduced) {
      const pivotAcc = chainLen * aAcc + 0.9 * bodyAcc;
      const acc =
        -dg.omega * dg.omega * dg.theta -
        2 * 0.1 * dg.omega * dg.vel -
        (0.15 * pivotAcc) / dg.length +
        8 * (push + 0.6 * windNoise(t, dg.phase) * (0.3 + strength));
      dg.vel += acc * dt;
      dg.theta += dg.vel * dt;
      dg.theta = clamp(dg.theta, -0.8, 0.8);
    }
    dg.group.rotation.z = dg.theta - dyn.b;
  }

  // Report the body's pose so the (invisible) grab area can follow it.
  onPose(bx, by - 0.55 * Math.cos(dyn.b), dyn.b, lerp(HIT_W_DAY, HIT_W_NIGHT, d));
}

// ────────────────────────────────────────────────────────────────────────────
// React wrapper
// ────────────────────────────────────────────────────────────────────────────

function Scene({
  environment,
  reducedMotion,
  dragRef,
  duskRef,
  chainLen,
  grabRef,
  scale,
}: {
  environment: Environment;
  reducedMotion: boolean;
  dragRef: { current: OrnamentDrag };
  duskRef: { current: number };
  chainLen: number;
  grabRef: RefObject<HTMLDivElement | null>;
  scale: number;
}) {
  const rig = useMemo(() => buildRig(), []);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const envRef = useRef(environment);
  envRef.current = environment;
  const journeyRef = useRef(journeyProgress.get());
  const dyn = useRef<Dynamics>({
    dusk: duskFor(environment, journeyProgress.get()),
    a: 0,
    aV: 0,
    b: 0,
    bV: 0,
    ext: 0,
    last: 0,
    flickerSeed: Math.random() * 10,
  });

  // Reflections without any image download: a small procedural studio, baked once.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    pmrem.dispose();
    invalidate();
    return () => {
      scene.environment = null;
      target.dispose();
    };
  }, [gl, scene, invalidate]);

  useEffect(() => {
    const off = journeyProgress.on("change", (v) => {
      journeyRef.current = v;
      if (reducedMotion) invalidate();
    });
    return off;
  }, [reducedMotion, invalidate]);

  useEffect(() => {
    invalidate();
  }, [environment, reducedMotion, invalidate]);

  // Occasionally a gust is strong enough to ring the chime (it has its own quiet-gap rule).
  useEffect(() => {
    if (reducedMotion) return;
    return onWindGust((strength) => {
      ringChime(strength, duskRef.current ?? 0);
    });
  }, [reducedMotion, duskRef]);

  useEffect(() => () => rig.dispose(), [rig]);

  useFrame((_, delta) => {
    const now = performance.now();
    const target = duskFor(envRef.current, journeyRef.current);
    updateRig(
      rig,
      dyn.current,
      now,
      delta,
      target,
      reducedMotion,
      dragRef.current ?? { x: 0, y: 0, on: false },
      chainLen,
      (x, y, angle, hitW) => {
        const el = grabRef.current;
        if (!el) return;
        const w = hitW * scale;
        const h = HIT_H * scale;
        const px = NAIL_X * scale + x * PPU * scale - w / 2;
        const py = -y * PPU * scale - h / 2;
        el.style.width = `${w.toFixed(1)}px`;
        el.style.height = `${h.toFixed(1)}px`;
        el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) rotate(${angle.toFixed(4)}rad)`;
      },
    );
    duskRef.current = dyn.current.dusk;
    // With reduced motion the loop only runs on demand: keep going until it has settled.
    if (reducedMotion && Math.abs(dyn.current.dusk - target) > 0.0005) invalidate();
  });

  return <primitive object={rig.root} />;
}

export type CelestialOrnamentProps = {
  environment: Environment;
  /** 1 = designed size. */
  scale?: number;
  /** Distance from the nail to the ring, in px at scale 1. */
  chainLength?: number;
  reducedMotion?: boolean;
  dragOffset?: { x: number; y: number };
  isDragging?: boolean;
  /** Written every frame with the current dusk (0 day … 1 night). */
  duskRef?: { current: number };
  /** Pointer handlers for the invisible grab area (drag / pull to change chapter). */
  dragHandlers?: HTMLAttributes<HTMLDivElement>;
};

const ZERO_DUSK = { current: 0 };

export function CelestialOrnament({
  environment,
  scale = 1,
  chainLength = 250,
  reducedMotion = false,
  dragOffset = { x: 0, y: 0 },
  isDragging = false,
  duskRef = ZERO_DUSK,
  dragHandlers,
}: CelestialOrnamentProps) {
  const dragRef = useRef<OrnamentDrag>({ x: 0, y: 0, on: false });
  dragRef.current = { x: dragOffset.x, y: dragOffset.y, on: isDragging };
  const grabRef = useRef<HTMLDivElement>(null);

  const width = Math.round(CANVAS_W * scale);
  const height = Math.round(CANVAS_H * scale);
  const zoom = PPU * scale;

  const content = (
    <div
      className="celestial-ornament"
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        right: `${NAIL_FROM_RIGHT - (CANVAS_W - NAIL_X) * scale}px`,
        width,
        height,
        pointerEvents: "none",
        zIndex: 50,
      }}
    >
      <style>{`
        @media (max-width: 767px) { .celestial-ornament { display: none !important; } }
        /* r3f wraps the canvas in extra divs; none of them may catch clicks (navbar buttons sit underneath). */
        .celestial-ornament, .celestial-ornament > div:not(.profile-companion__drag-target), .celestial-ornament > div:not(.profile-companion__drag-target) * { pointer-events: none !important; }
        .celestial-ornament canvas { display: block; background: transparent; }
      `}</style>
      <Canvas
        orthographic
        frameloop={reducedMotion ? "demand" : "always"}
        camera={{ position: [(CANVAS_W / 2 - NAIL_X) / PPU, -(height / 2) / zoom, 10], rotation: [0, 0, 0], zoom }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        style={{ width: "100%", height: "100%", background: "transparent", pointerEvents: "none" }}
        onCreated={({ gl, scene }) => {
          scene.background = null;
          gl.setClearColor(0x000000, 0);
        }}
      >
        <Scene
          environment={environment}
          reducedMotion={reducedMotion}
          dragRef={dragRef}
          duskRef={duskRef}
          chainLen={chainLength / PPU}
          grabRef={grabRef}
          scale={scale}
        />
      </Canvas>
      {/* Invisible grab area over the ornament. `profile-companion__drag-target` keeps Fluppy stepping aside. */}
      <div
        ref={grabRef}
        className="profile-companion__drag-target"
        {...dragHandlers}
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: HIT_W_DAY * scale,
          height: HIT_H * scale,
          pointerEvents: "auto",
          cursor: isDragging ? "grabbing" : "grab",
          touchAction: "none",
          userSelect: "none",
          background: "transparent",
        }}
      />
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : null;
}