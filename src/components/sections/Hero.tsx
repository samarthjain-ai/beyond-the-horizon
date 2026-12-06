import { useEffect, useRef, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { staggerDelay } from "@/lib/motion";
import { useQuery } from "@tanstack/react-query";
import { profileQuery } from "@/lib/queries";
import { ArrowRight, Compass, Mail, Rocket } from "lucide-react";
import { ResumeButton } from "@/components/site/ResumeButton";

// Static fallback — mirrors About.tsx's STATIC_PHOTO constant
const STATIC_PHOTO = "/assets/images/profile.jpg";

function TypingRoles({ roles }: { roles: string[] }) {
  const [i, setI] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);
  // B7: only reset the typewriter when roles go from empty → populated for the first time.
  const seenRolesRef = useRef(false);
  useEffect(() => {
    if (!seenRolesRef.current && roles.length > 0) {
      seenRolesRef.current = true;
      setI(0);
      setText("");
      setDeleting(false);
    }
  }, [roles.length]);

  useEffect(() => {
    if (roles.length === 0) return;
    const current = roles[i % roles.length];
    const speed = deleting ? 40 : 80;
    const t = setTimeout(() => {
      if (!deleting) {
        const next = current.slice(0, text.length + 1);
        setText(next);
        if (next.length === current.length) setTimeout(() => setDeleting(true), 1400);
      } else {
        const next = current.slice(0, text.length - 1);
        setText(next);
        if (next.length === 0) {
          setDeleting(false);
          setI((v) => v + 1);
        }
      }
    }, speed);
    return () => clearTimeout(t);
  }, [text, deleting, i, roles]);
  return (
    <span className="neon-text font-display text-lg sm:text-xl">
      {text}
      <span className="ml-1 inline-block h-[1em] w-[2px] align-middle bg-primary animate-blink" />
    </span>
  );
}

export function Hero() {
  const { data: profile } = useQuery(profileQuery);
  const [avatarSrc, setAvatarSrc] = useState<string>(STATIC_PHOTO);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    if (profile?.avatar_url) {
      setAvatarSrc(profile.avatar_url);
      setAvatarFailed(false);
    }
  }, [profile?.avatar_url]);

  const handleAvatarError = () => {
    if (avatarSrc !== STATIC_PHOTO) {
      setAvatarSrc(STATIC_PHOTO);
    } else {
      setAvatarFailed(true);
    }
  };

  const configuredRoles = Array.isArray(profile?.hero_roles)
    ? profile.hero_roles.filter(
        (role): role is string => typeof role === "string" && role.length > 0,
      )
    : [];
  const roles =
    configuredRoles.length > 0
      ? configuredRoles
      : [
          "AI Engineer",
          "Machine Learning Enthusiast",
          "Generative AI Learner",
          "Python Developer",
          "Tech Explorer",
        ];

  return (
    <section id="home" className="hero-section relative flex min-h-screen items-center pt-32 pb-20">
      <div className="container-wide grid items-center gap-14">
        <div>
          <Reveal
            delay={staggerDelay(0)}
            className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm text-muted-foreground"
          >
            {/* Small circular avatar reusing the same source as About section */}
            {!avatarFailed ? (
              <img
                src={avatarSrc}
                alt={profile?.name ?? "Profile"}
                onError={handleAvatarError}
                className="h-7 w-7 rounded-full object-cover object-top shrink-0"
              />
            ) : (
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full aurora-badge text-[10px] font-bold text-white">
                {(profile?.name ?? "S")
                  .split(" ")
                  .map((w: string) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
            )}
            Hello <span className="inline-block animate-float-slow">👋</span>
            <span className="text-foreground">I'm glad you're here</span>
          </Reveal>

          <Reveal
            as="h1"
            delay={staggerDelay(1)}
            className="pixel-title mt-6 text-5xl sm:text-6xl md:text-7xl"
          >
            {profile?.name ?? "Samarth Jain"}
          </Reveal>

          <Reveal
            as="p"
            delay={staggerDelay(2)}
            className="mt-4 font-display text-2xl sm:text-3xl text-gradient"
          >
            AI Engineer in the Making
          </Reveal>

          <Reveal
            as="p"
            delay={staggerDelay(3)}
            className="mt-3 text-sm uppercase tracking-[0.3em] text-muted-foreground"
          >
            Building • Learning • Exploring
          </Reveal>

          <Reveal as="p" delay={staggerDelay(4)} className="mt-6">
            <TypingRoles roles={roles} />
          </Reveal>

          <Reveal
            as="p"
            delay={staggerDelay(5)}
            className="mt-6 max-w-xl leading-relaxed text-muted-foreground"
          >
            {profile?.tagline ??
              "B.Tech Artificial Intelligence student and Microsoft Learn Student Ambassador, building intelligent systems one milestone at a time."}
          </Reveal>

          <Reveal delay={staggerDelay(6)} className="mt-9 flex flex-wrap gap-3">
            <a
              href="#journey"
              onClick={() => window.dispatchEvent(new Event("portfolio:celebrate"))}
              className="group inline-flex h-12 items-center gap-2 px-6 pixel-btn btn-gradient"
            >
              <Compass className="size-4" /> Explore My Journey
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </a>
            <a
              href="#projects"
              onClick={() => window.dispatchEvent(new Event("portfolio:celebrate"))}
              className="inline-flex h-12 items-center gap-2 px-6 pixel-btn glass text-primary"
            >
              <Rocket className="size-4" /> View Projects
            </a>
            <ResumeButton
              label="Download Resume"
              className="inline-flex h-12 items-center gap-2 px-6 pixel-btn glass text-foreground hover:text-primary"
            />
            <a
              href="#contact"
              className="inline-flex h-12 items-center gap-2 px-6 pixel-btn glass text-muted-foreground hover:text-primary"
            >
              <Mail className="size-4" /> Let's Connect
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}