import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { projectsQuery } from "@/lib/queries";
import { motion, AnimatePresence } from "framer-motion";
import { Reveal } from "@/components/motion/Reveal";
import { hoverLift, overlayTransition, staggerDelay, tapPress } from "@/lib/motion";
import { Github, ExternalLink, Search, X } from "lucide-react";
import { SectionHeader } from "./About";
import { QueryState } from "@/components/site/QueryState";

const CATEGORIES = ["All", "AI", "Python", "Machine Learning", "Web", "IoT", "Hackathon"];

type Project = {
  id: string;
  title: string;
  slug: string;
  short_desc: string;
  description: string;
  problem: string | null;
  solution: string | null;
  features: unknown;
  tech: string[];
  category: string;
  cover_url: string | null;
  gallery: unknown;
  github_url: string | null;
  live_url: string | null;
  challenges: string | null;
  future: string | null;
  published: boolean;
};

export function Projects() {
  const { data: projects = [], isLoading, error, refetch } = useQuery(projectsQuery);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [active, setActive] = useState<Project | null>(null);

  const filtered = useMemo(() => {
    return projects
      .filter((p) => p.published)
      .filter((p) => (cat === "All" ? true : p.category === cat))
      .filter((p) =>
        q
          ? (p.title + p.short_desc + (p.tech ?? []).join(" "))
              .toLowerCase()
              .includes(q.toLowerCase())
          : true,
      );
  }, [projects, cat, q]);

  return (
    // E5: pb-28 ensures the bottom cards clear the fixed CHAPTERS/⌘K buttons
    <section id="projects" className="pt-20 pb-28">
      <div className="container-wide">
        <SectionHeader
          eyebrow="Projects"
          title="Selected work"
          kicker="Systems, tools, and experiments."
        />
        <div className="mt-8 flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-full text-sm transition-all ${
                  cat === c
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                    : "glass hover:text-primary"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search projects…"
              className="glass h-10 pl-9 pr-3 rounded-xl outline-none focus:ring-2 ring-primary/40 text-sm w-full md:w-64"
            />
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="col-span-full">
            <QueryState loading={isLoading} error={error} onRetry={() => void refetch()} />
          </div>
          {!isLoading && !error && filtered.length === 0 && (
            <div className="col-span-full">
              {q || cat !== "All" ? (
                <QueryState empty="No projects match these filters." />
              ) : (
                <div className="glass rounded-2xl p-8 text-center">
                  <p className="font-display text-lg">The project archive is being curated.</p>
                  <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
                    New project case studies are being prepared.
                  </p>
                </div>
              )}
            </div>
          )}
          {filtered.map((p, i) => (
            <Reveal key={p.id} delay={staggerDelay(i)} className="h-full min-w-0">
              <motion.button
                onClick={() => setActive(p as Project)}
                whileHover={hoverLift}
                whileTap={tapPress}
                className="flex h-full w-full min-w-0 flex-col items-stretch justify-start whitespace-normal text-left glass rounded-2xl p-5 sm:p-6 group hover:shadow-2xl hover:shadow-primary/10 transition-shadow duration-300"
              >
                <div className="aspect-video shrink-0 rounded-xl bg-gradient-to-br from-primary/20 to-secondary/10 mb-4 overflow-hidden">
                  {p.cover_url ? (
                    <img
                      src={p.cover_url}
                      alt={p.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                      // E6: graceful fallback when image fails to load — replace with initials
                      onError={(e) => {
                        const el = e.currentTarget;
                        el.style.display = "none";
                        const parent = el.parentElement;
                        if (parent && !parent.querySelector(".cover-fallback")) {
                          const fb = document.createElement("div");
                          fb.className =
                            "cover-fallback grid h-full w-full place-items-center font-display font-bold text-xl text-primary/70";
                          fb.textContent = p.title
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase() ?? "")
                            .join("");
                          parent.appendChild(fb);
                        }
                      }}
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center font-display font-bold text-xl text-primary/70">
                      {p.title
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase() ?? "")
                        .join("")}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                  <h3 className="min-w-0 flex-[1_1_10rem] font-display font-semibold text-base sm:text-lg group-hover:text-primary transition-colors leading-snug [overflow-wrap:anywhere]">
                    {p.title}
                  </h3>
                  <span className="max-w-full text-xs leading-snug px-2 py-0.5 rounded-full bg-accent/40 text-accent-foreground [overflow-wrap:anywhere]">
                    {p.category}
                  </span>
                </div>
                <p className="mt-2 min-w-0 text-sm text-muted-foreground line-clamp-2 leading-relaxed [overflow-wrap:anywhere]">
                  {p.short_desc}
                </p>
                <div className="mt-4 flex min-w-0 flex-wrap gap-1.5">
                  {(p.tech ?? []).slice(0, 4).map((t) => (
                    <span
                      key={t}
                      className="max-w-full text-[10px] leading-snug px-2 py-0.5 rounded-full border border-glass-border text-muted-foreground [overflow-wrap:anywhere]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </motion.button>
            </Reveal>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {active && <ProjectModal project={active} onClose={() => setActive(null)} />}
      </AnimatePresence>
    </section>
  );
}

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const features = (Array.isArray(project.features) ? project.features : []) as string[];
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={overlayTransition}
      onClick={onClose}
      className="fixed inset-0 z-[200] grid place-items-center bg-background/70 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 8 }}
        transition={overlayTransition}
        onClick={(e) => e.stopPropagation()}
        className="glass rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-8 relative"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 grid place-items-center h-9 w-9 rounded-full hover:bg-accent/40"
          aria-label="Close"
        >
          <X className="size-4" />
        </button>
        <div className="mb-6 grid aspect-video place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary/30 to-secondary/20">
          {project.cover_url ? (
            <img
              src={project.cover_url}
              alt={project.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center font-display font-bold text-2xl text-primary/70">
              {project.title
                .split(/\s+/)
                .slice(0, 2)
                .map((w: string) => w[0]?.toUpperCase() ?? "")
                .join("")}
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <h3 className="font-display text-3xl font-bold">{project.title}</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-accent/40">{project.category}</span>
        </div>
        <p className="mt-3 text-muted-foreground">{project.description}</p>

        {project.problem && <Block title="Problem" body={project.problem} />}
        {project.solution && <Block title="Solution" body={project.solution} />}
        {features.length > 0 && (
          <div className="mt-6">
            <h4 className="font-display font-semibold mb-2">Features</h4>
            <ul className="grid sm:grid-cols-2 gap-2">
              {features.map((f) => (
                <li key={f} className="text-sm px-3 py-2 rounded-lg glass">
                  • {f}
                </li>
              ))}
            </ul>
          </div>
        )}
        {project.tech?.length > 0 && (
          <div className="mt-6">
            <h4 className="font-display font-semibold mb-2">Technologies</h4>
            <div className="flex flex-wrap gap-2">
              {project.tech.map((t) => (
                <span key={t} className="px-2.5 py-1 rounded-full text-xs glass">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}
        {project.challenges && <Block title="Challenges" body={project.challenges} />}
        {project.future && <Block title="Future Improvements" body={project.future} />}

        <div className="mt-8 flex flex-wrap gap-3">
          {project.github_url && (
            <a
              href={project.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl glass hover:text-primary"
            >
              <Github className="size-4" /> GitHub
            </a>
          )}
          {project.live_url && (
            <a
              href={project.live_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-primary text-primary-foreground"
            >
              <ExternalLink className="size-4" /> Live Demo
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function Block({ title, body }: { title: string; body: string }) {
  return (
    <div className="mt-6">
      <h4 className="font-display font-semibold mb-2">{title}</h4>
      <p className="text-sm text-muted-foreground whitespace-pre-line">{body}</p>
    </div>
  );
}