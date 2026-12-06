import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTheme } from "@/lib/theme";
import { Moon, Sun, Menu, X, Volume2, VolumeX } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { profileQuery, sectionsQuery } from "@/lib/queries";
import type { SiteSection } from "@/components/sections/CustomSection";
import { ResumeButton } from "@/components/site/ResumeButton";
import { AudioControl } from "@/components/site/AudioControl";
import { setMaster, useAudioSettings } from "@/lib/audio-settings";

const DEFAULT_NAV = [
  { href: "#home", label: "Home" },
  { href: "#about", label: "About" },
  { href: "#projects", label: "Projects" },
  { href: "#education", label: "Education" },
  { href: "#journey", label: "Journey" },
  { href: "#experience", label: "Experience" },
  { href: "#achievements", label: "Achievements" },
  { href: "#tech", label: "Tech Stack" },
  { href: "#gallery", label: "Gallery" },
  { href: "#contact", label: "Contact" },
];

export function Navbar({ activeId }: { activeId?: string }) {
  const { environment, toggleEnvironment } = useTheme();
  const nextEnv = environment === "night" ? "Day mode" : "Night mode";
  const { master: soundEnabled } = useAudioSettings();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { data: profile } = useQuery(profileQuery);
  const { data: sections = [] } = useQuery(sectionsQuery);

  const configuredSections = sections as SiteSection[];
  const configuredNav =
    configuredSections.length === 0
      ? DEFAULT_NAV
      : configuredSections
          .filter((s) => s.enabled && s.key !== "stats")
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((s) => ({ href: `#${s.key === "hero" ? "home" : s.key}`, label: s.label }));
  const nav = configuredNav;
  const primaryNav = nav.filter(({ href }) =>
    ["#home", "#about", "#projects", "#experience", "#contact"].includes(href),
  );
  const activeNavItem = nav.find(({ href }) => href.slice(1) === activeId);
  const showActiveChapter =
    activeNavItem && !primaryNav.some(({ href }) => href === activeNavItem.href);

  function toggleSound() {
    setMaster(!soundEnabled);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-[padding] duration-300 ease-out ${scrolled ? "py-2" : "py-4"}`}
    >
      <div className="container-wide">
        <nav className="glass px-3 md:px-5 py-3 flex items-center gap-4" aria-label="Primary">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <span className="grid place-items-center h-9 w-9 aurora-badge font-display text-[10px] border-2 border-pixel-line group-hover:-translate-y-0.5 transition-transform">
              SJ
            </span>
            <span className="hidden sm:inline font-display text-[11px]">
              {profile?.name ?? "Samarth Jain"}
            </span>
          </Link>

          <ul className="hidden xl:flex items-center gap-0.5 mx-auto">
            {primaryNav.map((n) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  className={`px-2.5 py-1.5 text-xs uppercase tracking-wide transition-colors ${
                    activeId === n.href.slice(1)
                      ? "text-primary"
                      : "text-muted-foreground hover:text-primary"
                  }`}
                  aria-current={activeId === n.href.slice(1) ? "page" : undefined}
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          {showActiveChapter && (
            <a
              href={activeNavItem.href}
              aria-current="page"
              className="hidden xl:inline-flex items-center rounded-full border border-primary/45 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary"
            >
              {activeNavItem.label}
            </a>
          )}

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleEnvironment}
              aria-label={`Switch to ${nextEnv}`}
              title={`Switch to ${nextEnv}`}
              className="grid place-items-center h-9 w-9 border-2 border-pixel-line hover:text-primary transition-colors"
            >
              {environment === "night" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <AudioControl />
            <ResumeButton className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 pixel-btn bg-transparent text-foreground border-glass-border hover:text-primary" />
            <button
              className="xl:hidden grid place-items-center h-9 w-9 border-2 border-pixel-line"
              onClick={() => setOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={open}
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </nav>
        {open && (
          <div className="xl:hidden mt-2 glass p-2">
            <ul className="flex flex-col">
              <li>
                <button
                  type="button"
                  onClick={toggleSound}
                  data-sound-toggle
                  className="flex w-full items-center justify-between px-4 py-2 text-xs uppercase tracking-wide hover:text-primary"
                  aria-pressed={soundEnabled}
                >
                  <span>{soundEnabled ? "Sound on" : "Sound off"}</span>
                  {soundEnabled ? (
                    <Volume2 className="size-3.5" />
                  ) : (
                    <VolumeX className="size-3.5" />
                  )}
                </button>
              </li>
              {nav.map((n) => (
                <li key={n.href}>
                  <a
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={`block px-4 py-2 text-xs uppercase tracking-wide hover:text-primary ${
                      activeId === n.href.slice(1) ? "text-primary" : ""
                    }`}
                    aria-current={activeId === n.href.slice(1) ? "page" : undefined}
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </header>
  );
}