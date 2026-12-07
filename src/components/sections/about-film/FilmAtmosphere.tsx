import { motion, useTransform, type MotionValue } from "framer-motion";

/** Light and depth layers behind and in front of the content, on the shared timeline. */
export function FilmAtmosphere({
  progress,
  compact = false,
}: {
  progress: MotionValue<number>;
  compact?: boolean;
}) {
  const depth = useTransform(progress, [0, 0.12, 1], [0, 1, 1]);
  const coolX = useTransform(progress, [0, 0.35, 0.8, 1], ["-18%", "10%", "24%", "8%"]);
  const coolY = useTransform(progress, [0, 1], ["8%", "-14%"]);
  const warm = useTransform(progress, [0.3, 0.7, 0.9, 1], [0, 0.35, 0.7, 1]);
  const warmY = useTransform(progress, [0.3, 1], ["40%", "0%"]);
  const sweepX = useTransform(progress, [0.57, 0.77], ["-120%", "320%"]);
  const sweepOpacity = useTransform(progress, [0.57, 0.62, 0.72, 0.77], [0, 1, 1, 0]);
  return (
    <div aria-hidden className="film-atmosphere">
      <motion.div
        className="film-atmosphere__cool"
        style={{ x: coolX, y: coolY, opacity: depth }}
      />
      <motion.div className="film-atmosphere__warm" style={{ y: warmY, opacity: warm }} />
      {/* The light sweep is a desktop-only flourish; one fewer full-size layer on phones. */}
      {!compact && (
        <motion.div
          className="film-atmosphere__sweep"
          style={{ x: sweepX, opacity: sweepOpacity }}
        />
      )}
    </div>
  );
}

export function FilmForeground({
  progress,
  compact = false,
}: {
  progress: MotionValue<number>;
  compact?: boolean;
}) {
  const near = useTransform(progress, [0, 1], ["30vh", "-75vh"]);
  const far = useTransform(progress, [0, 1], ["10vh", "-28vh"]);
  return (
    <div aria-hidden className="film-foreground">
      <motion.div
        className="film-foreground__motes film-foreground__motes--far"
        style={{ y: far }}
      />
      {/* The near layer is the tallest raster in the scene; skipped on phones. */}
      {!compact && (
        <motion.div
          className="film-foreground__motes film-foreground__motes--near"
          style={{ y: near }}
        />
      )}
    </div>
  );
}