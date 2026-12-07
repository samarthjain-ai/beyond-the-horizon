import { motion, useTransform, type MotionValue } from "framer-motion";
import type { ReactNode } from "react";

//                 arrive  settle  transform story  identity skills  release
const TIMELINE = [0, 0.085, 0.15, 0.33, 0.55, 0.8, 1];

/**
 * Three nested wrappers, one job each, so no two animations share a transform:
 *   rig  → position, size, perspective
 *   mask → clip-path shape
 *   zoom → image scale
 */
export function FilmPoster({
  progress,
  still,
  compact,
  children,
}: {
  progress: MotionValue<number>;
  still: boolean;
  compact: boolean;
  children: ReactNode;
}) {
  const k = compact ? 0.35 : 1;
  const scale = useTransform(
    progress,
    TIMELINE,
    compact ? [0.86, 0.92, 0.96, 1.02, 0.96, 0.94, 0.9] : [0.72, 0.82, 0.92, 1.1, 0.95, 0.9, 0.8],
  );
  const rotateY = useTransform(
    progress,
    TIMELINE,
    [22, 12, 5, -13, 10, -8, 0].map((v) => v * k),
  );
  const rotateZ = useTransform(
    progress,
    TIMELINE,
    [-3, -1.5, 0, 2.2, -1.4, 1, 0].map((v) => v * k),
  );
  const x = useTransform(
    progress,
    TIMELINE,
    [-14, -7, 0, 11, -5, 4, 0].map((v) => `${v * k}%`),
  );
  const y = useTransform(
    progress,
    TIMELINE,
    [54, 22, 0, -14, 4, 8, -18].map((v) => v * k),
  );
  const zoom = useTransform(progress, TIMELINE, [
    1,
    1,
    1.03,
    compact ? 1.24 : 1.42,
    1.06,
    1.16,
    1.02,
  ]);

  // Scene 1: a slanted wipe opens the poster (settled after the first 8.5% of the timeline).
  const reveal = useTransform(progress, [0, 0.085], [0, 140]);
  const openMask = useTransform(reveal, (r) => {
    const top = Math.min(100, r);
    const bottom = Math.min(100, Math.max(0, r - 40));
    return `polygon(0% 0%, ${top}% 0%, ${bottom}% 100%, 0% 100%)`;
  });
  // Scenes 2–5: corners cut in and out as the shot changes (desktop only: it repaints
  // the photo every frame while scrolling).
  const cut = useTransform(progress, TIMELINE, [0, 0, 0, 13, 3, 10, 0]);
  const cutMask = useTransform(
    cut,
    (c) => `polygon(${c}% 0%, 100% 0%, 100% ${100 - c}%, ${100 - c}% 100%, 0% 100%, 0% ${c}%)`,
  );

  const slashX = useTransform(
    progress,
    [0.15, 0.34, 0.54, 0.57, 0.77],
    ["-160%", "260%", "-160%", "-160%", "260%"],
  );
  const shade = useTransform(progress, TIMELINE, [0.35, 0.12, 0, 0, 0.16, 0.24, 0.1]);

  return (
    <div className="film-poster">
      <motion.div
        className="film-poster__rig"
        style={still ? undefined : { scale, rotateY, rotateZ, x, y, transformPerspective: 1100 }}
      >
        <motion.div
          className="film-poster__mask"
          style={still ? undefined : { clipPath: openMask }}
        >
          <motion.div
            className="film-poster__cut"
            style={still || compact ? undefined : { clipPath: cutMask }}
          >
            <motion.div className="film-poster__zoom" style={still ? undefined : { scale: zoom }}>
              {children}
            </motion.div>
            {!still && (
              <>
                <motion.div aria-hidden className="film-poster__shade" style={{ opacity: shade }} />
                {!compact && (
                  <motion.div aria-hidden className="film-poster__slash" style={{ x: slashX }} />
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}