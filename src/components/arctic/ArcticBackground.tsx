import { useEffect, useRef } from "react";

/**
 * Ambient particle overlay for the shared day/night background.
 * Respects prefers-reduced-motion and scales down on small screens.
 */

type Particle = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  a: number;
  phase: number;
};

function readVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function ArcticBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = window.innerWidth < 768;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const palette = { ice: "#80d8ff" };

    const syncPalette = () => {
      palette.ice = readVar("--ice-bright", palette.ice);
    };
    syncPalette();

    const themeObserver = new MutationObserver(syncPalette);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const particleCount = reduce ? 0 : small ? 26 : 70;

    let particles: Particle[] = [];

    const resize = () => {
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      // The mobile address bar growing or shrinking changes the height by ~50-110px while
      // scrolling. Rebuilding the canvas and re-seeding every particle then looked like a
      // flicker, so small height-only changes are ignored.
      if (width && nextWidth === width && Math.abs(nextHeight - height) < 160) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      particles = Array.from({ length: particleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.8 + 0.5,
        vx: (Math.random() - 0.5) * 0.18,
        vy: -(Math.random() * 0.14 + 0.03),
        a: Math.random() * 0.5 + 0.15,
        phase: Math.random() * Math.PI * 2,
      }));
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const mouse = { x: 0, tx: 0 };
    const onMove = (e: MouseEvent) => {
      mouse.tx = e.clientX / window.innerWidth - 0.5;
    };
    if (!reduce && !small) window.addEventListener("mousemove", onMove, { passive: true });

    let raf = 0;

    const frame = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.05;

      ctx.clearRect(0, 0, width, height);

      // ice particles
      ctx.save();
      ctx.fillStyle = palette.ice;
      for (const p of particles) {
        p.x += p.vx + mouse.x * 0.25;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        const twinkle = 0.72 + Math.sin(now * 0.0014 + p.phase) * 0.28;
        ctx.globalAlpha = p.a * twinkle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
      } else {
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return <canvas aria-hidden ref={canvasRef} className="arctic-particles" />;
}