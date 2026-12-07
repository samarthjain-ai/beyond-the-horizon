import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useTransform } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { profileQuery, techStackQuery } from "@/lib/queries";
import { Reveal } from "@/components/motion/Reveal";
import { FilmAtmosphere, FilmForeground } from "@/components/sections/about-film/FilmAtmosphere";
import { FilmEnding } from "@/components/sections/about-film/FilmEnding";
import { DepthCard, MaskLine, Shot, SkillPill } from "@/components/sections/about-film/FilmParts";
import { FilmPoster } from "@/components/sections/about-film/FilmPoster";
import { splitBio } from "@/components/sections/about-film/splitBio";
import { useFilmProgress } from "@/components/sections/about-film/useFilmProgress";

// Static fallback — user drops their photo at public/assets/images/profile.jpg
const STATIC_PHOTO = "/assets/images/profile.jpg";

function ProfilePhoto({ src, name }: { src: string | null | undefined; name: string }) {
  // imgSrc starts at STATIC_PHOTO (safe default before the query loads).
  // When the query resolves and `src` arrives we switch to it via useEffect.
  const [imgSrc, setImgSrc] = useState<string>(STATIC_PHOTO);
  const [failed, setFailed] = useState(false);
  // Keep a ref so handleError always reads the current value, not a stale closure.
  const imgSrcRef = useRef(imgSrc);

  useEffect(() => {
    if (src) {
      // Admin-uploaded URL just arrived — reset any previous failure and show it.
      imgSrcRef.current = src;
      setImgSrc(src);
      setFailed(false);
    }
  }, [src]);

  const handleError = () => {
    if (imgSrcRef.current !== STATIC_PHOTO) {
      // Admin URL failed → try the local static file
      imgSrcRef.current = STATIC_PHOTO;
      setImgSrc(STATIC_PHOTO);
    } else {
      // Static file also missing → show initials placeholder
      setFailed(true);
    }
  };

  const initials = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {failed ? (
        /* Initials placeholder — same gold badge style as the navbar logo */
        <div className="w-full h-full grid place-items-center aurora-badge">
          <span className="font-display text-6xl font-bold text-white/90 select-none">
            {initials}
          </span>
        </div>
      ) : (
        <img
          src={imgSrc}
          alt={name}
          width={480}
          height={600}
          loading="eager"
          decoding="async"
          onError={handleError}
          className="w-full h-full object-cover object-top"
          style={{ display: "block" }}
        />
      )}
    </>
  );
}

const FALLBACK_BIO =
  "I'm a B.Tech Artificial Intelligence student passionate about building intelligent systems. I work at the intersection of machine learning, generative AI, and product engineering — turning ideas into deployable AI experiences.";

/** Static layout for reduced motion and very short screens; compact movement on phones. */
function useFilmMode() {
  const reduced = useReducedMotion();
  const [screen, setScreen] = useState({ compact: false, short: false });
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    // Media-query listeners fire only when a breakpoint is crossed (not on every resize event),
    // and the state object is kept as-is when nothing changed, so no needless re-render.
    const narrow = window.matchMedia("(max-width: 899px)");
    const short = window.matchMedia("(max-height: 499px)");
    const update = () => {
      const next = { compact: narrow.matches, short: short.matches };
      setScreen((prev) =>
        prev.compact === next.compact && prev.short === next.short ? prev : next,
      );
    };
    update();
    setMounted(true);
    narrow.addEventListener("change", update);
    short.addEventListener("change", update);
    return () => {
      narrow.removeEventListener("change", update);
      short.removeEventListener("change", update);
    };
  }, []);
  return {
    compact: screen.compact,
    still: mounted && (Boolean(reduced) || screen.short),
  };
}

export function About() {
  const { compact, still } = useFilmMode();
  return <AboutFilm key={still ? "still" : "film"} compact={compact} still={still} />;
}

// Stable empty list so the skills memo does not recompute while the query loads.
const NO_TECH: { name: string }[] = [];

function AboutFilm({ compact, still }: { compact: boolean; still: boolean }) {
  const { data: profile } = useQuery(profileQuery);
  const { data: tech = NO_TECH } = useQuery(techStackQuery);
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progress = useFilmProgress(trackRef, stageRef, !still, !compact);
  const film = { progress, still, compact };

  const skills = useMemo(() => {
    const profileSkills = Array.isArray(profile?.skills)
      ? profile.skills.filter((skill): skill is string => typeof skill === "string")
      : [];
    return [...new Set([...tech.map((item) => item.name), ...profileSkills])];
  }, [profile?.skills, tech]);
  const pages = useMemo(
    () => splitBio(profile?.bio || FALLBACK_BIO, compact ? 190 : 250),
    [profile?.bio, compact],
  );

  // Scenes 1–3: the first page opens the chapter, the rest tell the story.
  const BIO_END = 0.55;
  const firstEnd = pages.length > 1 ? 0.27 : BIO_END;
  const slot = (BIO_END - firstEnd) / Math.max(1, pages.length - 1);
  const pageStart = (index: number) => (index === 0 ? 0.03 : firstEnd + (index - 1) * slot);
  const pageEnd = (index: number) => (index === 0 ? firstEnd : firstEnd + index * slot);

  const cards = [
    { label: "Focus", value: profile?.about_focus ?? "Applied AI" },
    { label: "Currently", value: profile?.about_currently ?? "B.Tech AI" },
    { label: "Community", value: profile?.about_community ?? "MLSA" },
  ];
  const pillStep = 0.1 / Math.max(1, skills.length - 1);

  const bar = useTransform(progress, [0, 1], [0, 1]);
  const headerScale = useTransform(progress, [0.12, 0.3], [1, compact ? 0.94 : 0.9]);

  return (
    <div className="about-chapter">
      <section
        id="about"
        ref={trackRef}
        className={`about-film ${still ? "about-film--still" : ""}`}
        // Long biographies get extra scroll room so no page flashes past.
        style={{ ["--film-extra" as string]: Math.max(0, pages.length - 3) }}
      >
        <div ref={stageRef} className="about-film__stage">
          {!still && <FilmAtmosphere progress={progress} compact={compact} />}

          <div className="about-film__frame container-wide">
            <motion.header
              className="about-film__header"
              style={still ? undefined : { scale: headerScale }}
            >
              <MaskLine {...film} enter={[0, 0.045]}>
                <span className="about-film__eyebrow">About</span>
              </MaskLine>
              <h2 className="pixel-title about-film__title">
                <MaskLine {...film} enter={[0.012, 0.062]}>
                  Engineering intelligence,
                </MaskLine>{" "}
                <MaskLine {...film} enter={[0.028, 0.08]}>
                  one system at a time
                </MaskLine>
              </h2>
            </motion.header>

            <div className="about-film__body">
              <FilmPoster progress={progress} still={still} compact={compact}>
                <ProfilePhoto src={profile?.avatar_url} name={profile?.name ?? "Samarth Jain"} />
              </FilmPoster>

              <div className="about-film__shots">
                {pages.map((lines, index) => {
                  const start = pageStart(index);
                  const end = pageEnd(index);
                  const span = end - start;
                  return (
                    <Shot
                      key={`${index}-${lines[0]}`}
                      {...film}
                      enter={start}
                      exit={[end - Math.min(0.016, span * 0.12), end + 0.006]}
                    >
                      <p className="film-bio">
                        {lines.map((line, i) => {
                          const from = start - 0.006 + (i * span * 0.3) / lines.length;
                          return (
                            <MaskLine
                              key={line}
                              {...film}
                              enter={[from, from + Math.min(0.045, span * 0.25)]}
                              className="film-bio__block"
                            >
                              {line}{" "}
                            </MaskLine>
                          );
                        })}
                      </p>
                    </Shot>
                  );
                })}

                <Shot {...film} enter={0.555} exit={[0.775, 0.805]}>
                  <div className="film-cards">
                    {cards.map((card, index) => (
                      <DepthCard
                        key={card.label}
                        {...film}
                        start={0.562 + index * 0.05}
                        {...card}
                      />
                    ))}
                  </div>
                </Shot>

                <Shot {...film} enter={0.805}>
                  <h3 className="film-skills__title">
                    <MaskLine {...film} enter={[0.808, 0.845]}>
                      Skills
                    </MaskLine>
                  </h3>
                  <ul className="film-skills">
                    {skills.map((skill, index) => (
                      <SkillPill key={skill} {...film} start={0.825 + index * pillStep}>
                        {skill}
                      </SkillPill>
                    ))}
                  </ul>
                </Shot>
              </div>
            </div>

            {!still && (
              <div aria-hidden className="about-film__rail">
                <motion.div style={{ scaleX: bar }} />
              </div>
            )}
          </div>

          {!still && <FilmForeground progress={progress} compact={compact} />}
        </div>
      </section>

      <FilmEnding still={still} />
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  kicker,
}: {
  eyebrow: string;
  title: string;
  kicker?: string;
}) {
  return (
    <Reveal className="text-center max-w-3xl mx-auto">
      <div className="inline-flex items-center gap-2 px-3 py-1.5 border-2 border-pixel-line bg-primary text-primary-foreground font-display text-[10px] uppercase tracking-widest">
        {eyebrow}
      </div>
      <h2 className="mt-5 pixel-title text-2xl sm:text-3xl md:text-4xl leading-tight">{title}</h2>
      {kicker && <p className="mt-4 text-base text-muted-foreground">{kicker}</p>}
    </Reveal>
  );
}