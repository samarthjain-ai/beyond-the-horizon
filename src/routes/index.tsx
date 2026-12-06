import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { About } from "@/components/sections/About";
import { Achievements } from "@/components/sections/Achievements";
import { Contact } from "@/components/sections/Contact";
import { CustomSection, type SiteSection } from "@/components/sections/CustomSection";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Gallery } from "@/components/sections/Gallery";
import { Hero } from "@/components/sections/Hero";
import { Journey } from "@/components/sections/Journey";
import { Outro } from "@/components/sections/Outro";
import { Projects } from "@/components/sections/Projects";
import { TechOrbit } from "@/components/sections/TechOrbit";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { ChapterNavigator } from "@/components/site/ChapterNavigator";
import { ChapterShell } from "@/components/site/ChapterShell";
import { ArcticBackground } from "@/components/arctic/ArcticBackground";
import { ProfileOrbit } from "@/components/arctic/ProfileOrbit";
import { sectionsQuery } from "@/lib/queries";
import { AudioDirector } from "@/components/site/AudioDirector";
import { useJourneyDriver } from "@/lib/journey";

import { ForestScenes } from "@/components/arctic/ForestScenes";

const DEFAULT_SECTION_ORDER = [
  "hero",
  "about",
  "projects",
  "education",
  "journey",
  "experience",
  "achievements",
  "tech",
  "gallery",
  "contact",
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Samarth Jain — Beyond the Horizon | Samarth Jain" },
      {
        name: "description",
        content:
          "Explore Samarth Jain's portfolio, projects, skills, experience, and achievements in AI and software engineering.",
      },
      { property: "og:title", content: "Samarth Jain — Beyond the Horizon | Samarth Jain" },
      {
        property: "og:description",
        content:
          "A portfolio of projects, skills, experience, journey and achievements in AI and software engineering.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/**
 * Updates the address bar without notifying the router. The router's patched
 * replaceState scrolls to the hash, which snapped the page mid-scroll.
 */
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True when something between `target` and `chapter` can still scroll in the wheel's direction. */
function nestedCanScroll(target: Element, chapter: HTMLElement, delta: number) {
  for (let el: Element | null = target; el && el !== chapter; el = el.parentElement) {
    if (!(el instanceof HTMLElement)) continue;
    const overflowY = getComputedStyle(el).overflowY;
    if (overflowY !== "auto" && overflowY !== "scroll") continue;
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    if (delta > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)
      return true;
  }
  return false;
}

function replaceHash(id: string) {
  History.prototype.replaceState.call(window.history, window.history.state, "", `#${id}`);
}

function Index() {
  const { data: sections = [] } = useQuery(sectionsQuery);
  const [isMobile, setIsMobile] = useState(false);
  const orderedSections = useMemo(() => {
    const configured = sections as SiteSection[];
    const customKeys = configured
      .filter((section) => section.is_custom)
      .map((section) => section.key);
    const allKeys = [...new Set([...DEFAULT_SECTION_ORDER, ...customKeys])].filter(
      (key) => key !== "stats",
    );

    return allKeys
      .filter((key) => configured.find((section) => section.key === key)?.enabled !== false)
      .sort((a, b) => {
        const aOrder =
          configured.find((section) => section.key === a)?.sort_order ??
          DEFAULT_SECTION_ORDER.indexOf(a);
        const bOrder =
          configured.find((section) => section.key === b)?.sort_order ??
          DEFAULT_SECTION_ORDER.indexOf(b);
        return aOrder - bOrder || allKeys.indexOf(a) - allKeys.indexOf(b);
      });
  }, [sections]);

  const chapterIds = useMemo(
    () => [...orderedSections.map((key) => (key === "hero" ? "home" : key)), "outro"],
    [orderedSections],
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const transitionTimerRef = useRef<number | null>(null);
  const transitionLockRef = useRef(false);
  const initialHashHandledRef = useRef(false);
  const previousChapterRef = useRef("");
  const wheelGestureRef = useRef({ last: 0, startedAtEdge: false, delta: 0 });
  const navigateToChapter = useCallback(
    (id: string, force = false) => {
      const nextIndex = chapterIds.indexOf(id);
      if (nextIndex < 0 || nextIndex === activeIndex || (transitionLockRef.current && !force))
        return;
      if (isMobile) {
        setActiveIndex(nextIndex);
        replaceHash(id);
        window.setTimeout(() => {
          document
            .querySelector<HTMLElement>(`[data-chapter="${id}"]`)
            ?.scrollIntoView({
              behavior: prefersReducedMotion() ? "auto" : "smooth",
              block: "start",
            });
        }, 0);
        return;
      }
      transitionLockRef.current = true;
      setActiveIndex(nextIndex);
      replaceHash(id);
      const destination = document.querySelector<HTMLElement>(`[data-chapter="${id}"]`);
      if (destination) destination.scrollTop = 0;
      window.setTimeout(() => {
        destination?.focus({ preventScroll: true });
      }, 40);
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = null;
        transitionLockRef.current = false;
        // 300ms is enough to complete the 200ms opacity fade with margin
      }, 440);
    },
    [activeIndex, chapterIds, isMobile],
  );
  const handleNextChapter = useCallback(() => {
    const nextChapter = chapterIds[activeIndex + 1];
    if (nextChapter) {
      navigateToChapter(nextChapter);
    } else {
      navigateToChapter("home");
    }
  }, [activeIndex, chapterIds, navigateToChapter]);
  // Stable elements: React skips unchanged sections when only the active chapter changes.
  const content = useMemo<Record<string, ReactNode>>(
    () => ({
      hero: <Hero />,
      about: <About />,
      projects: <Projects />,
      education: <Education />,
      journey: <Journey />,
      experience: <Experience />,
      achievements: <Achievements />,
      tech: <TechOrbit />,
      gallery: <Gallery />,
      contact: <Contact />,
    }),
    [],
  );

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const initialHash = window.location.hash.slice(1);
    const initialIndex = chapterIds.indexOf(initialHash);
    // Once only: repeating this would snap the page back while the visitor scrolls.
    if (initialIndex >= 0 && !initialHashHandledRef.current) {
      initialHashHandledRef.current = true;
      setActiveIndex(initialIndex);
      if (isMobile) {
        window.setTimeout(
          () =>
            document
              .querySelector<HTMLElement>(`[data-chapter="${initialHash}"]`)
              ?.scrollIntoView({ block: "start" }),
          0,
        );
      }
    }

    const onHashChange = () => {
      const id = window.location.hash.slice(1);
      if (chapterIds.includes(id)) navigateToChapter(id, true);
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
    };
  }, [activeIndex, chapterIds, isMobile, navigateToChapter]);

  useEffect(() => {
    if (!isMobile) {
      document.documentElement.classList.add("portfolio-viewport-lock");
      document.body.classList.add("portfolio-viewport-lock");
    }
    return () => {
      document.documentElement.classList.remove("portfolio-viewport-lock");
      document.body.classList.remove("portfolio-viewport-lock");
    };
  }, [isMobile]);

  // Give the visible chapter keyboard focus on load so native keys work without a first click.
  // Only when nothing else holds focus, and never scrolls the page.
  useEffect(() => {
    if (isMobile) return;
    const active = document.activeElement;
    if (active && active !== document.body && active !== document.documentElement) return;
    document
      .querySelector<HTMLElement>(".portfolio-chapter.is-active")
      ?.focus({ preventScroll: true });
  }, [isMobile]);

  useEffect(() => {
    if (activeIndex >= chapterIds.length) setActiveIndex(Math.max(0, chapterIds.length - 1));
  }, [activeIndex, chapterIds.length]);

  useEffect(() => {
    const chapterId = chapterIds[activeIndex];
    if (!chapterId) return;
    window.localStorage.setItem("portfolio:active-chapter", chapterId);
    window.dispatchEvent(new CustomEvent("portfolio:chapter", { detail: { chapterId } }));
    // Drive skeleton fade via body attribute so CSS can dim it on non-home chapters
    document.body.dataset.activeChapter = chapterId;
    document.body.dataset.previousChapter = previousChapterRef.current;
    previousChapterRef.current = chapterId;
  }, [activeIndex, chapterIds]);

  useEffect(() => {
    if (!isMobile) return;
    const chapters = Array.from(document.querySelectorAll<HTMLElement>("[data-chapter]"));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).at(-1);
        const id = visible?.target.getAttribute("data-chapter");
        const index = id ? chapterIds.indexOf(id) : -1;
        if (id && index >= 0 && index !== activeIndex) {
          setActiveIndex(index);
          replaceHash(id);
        }
      },
      // Whichever chapter crosses mid-screen is active, however tall it is.
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, [activeIndex, chapterIds, isMobile]);

  useEffect(() => {
    if (isMobile) return;
    return () => {
      if (transitionTimerRef.current) window.clearTimeout(transitionTimerRef.current);
      transitionLockRef.current = false;
    };
  }, [isMobile]);

  useEffect(() => {
    if (isMobile) return;
    const move = (direction: number) => {
      const nextIndex = Math.max(0, Math.min(chapterIds.length - 1, activeIndex + direction));
      if (nextIndex !== activeIndex) navigateToChapter(chapterIds[nextIndex]);
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.defaultPrevented) return; // pinch-zoom / already handled
      const target = event.target instanceof Element ? event.target : null;
      // Open menus and dialogs scroll themselves.
      if (target?.closest(".command-panel, .command-backdrop, .chapter-menu")) return;
      // Normalise delta: Firefox deltaMode=1 is lines (~18px each), deltaMode=2 is pages
      const pixelDelta =
        event.deltaMode === 1
          ? event.deltaY * 18
          : event.deltaMode === 2
            ? event.deltaY * 300
            : event.deltaY;
      if (pixelDelta === 0) return;
      // Find the active chapter directly: the cursor may be over the navbar, footer, companion
      // or another fixed layer that is not inside the chapter's DOM subtree.
      const chapter = document.querySelector<HTMLElement>(".portfolio-chapter.is-active");
      if (!chapter) return;
      const insideChapter = !!target && chapter.contains(target);
      // Tiny deltas over the chapter itself are left to the browser (native trackpad feel).
      if (insideChapter && Math.abs(pixelDelta) < 18) return;
      // A scrollable box inside the chapter (e.g. a long card) keeps its own wheel.
      if (insideChapter && target && nestedCanScroll(target, chapter, pixelDelta)) return;
      const atTop = chapter.scrollTop <= 0;
      const atBottom = chapter.scrollTop + chapter.clientHeight >= chapter.scrollHeight - 2;
      const direction = pixelDelta > 0 ? 1 : -1;
      const canContinueInsideChapter = pixelDelta > 0 ? !atBottom : !atTop;
      // A chapter changes only on a fresh gesture that starts at its edge,
      // so leftover momentum from scrolling a scene never throws you out of it.
      const gesture = wheelGestureRef.current;
      const isNewGesture =
        event.timeStamp - gesture.last > 220 || Math.sign(gesture.delta) !== direction;
      gesture.last = event.timeStamp;
      gesture.delta = pixelDelta;
      if (isNewGesture) gesture.startedAtEdge = !canContinueInsideChapter;
      if (canContinueInsideChapter) {
        // Over a layer outside the chapter the browser has nothing to scroll (the page is
        // locked), so forward the wheel to the chapter ourselves.
        if (!insideChapter) {
          event.preventDefault();
          chapter.scrollTop += pixelDelta;
        }
        return;
      }
      if (Math.abs(pixelDelta) < 18) return;
      event.preventDefault();
      if (!gesture.startedAtEdge) return;
      gesture.startedAtEdge = false;
      if (!transitionLockRef.current) move(direction);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      const tag = (event.target as HTMLElement)?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if ((event.target as HTMLElement)?.isContentEditable) return;
      if (event.target instanceof Element && event.target.closest(".command-panel")) return;
      // Scroll within a long chapter first; change chapter only from its edge.
      const chapter = document.querySelector<HTMLElement>(".portfolio-chapter.is-active");
      // Space activates focused buttons and links; otherwise it pages like PageDown/PageUp.
      const spaceScrolls =
        event.key === " " && !(event.target as Element | null)?.closest?.("button, a, summary");
      const step = spaceScrolls
        ? event.shiftKey
          ? -0.85
          : 0.85
        : (
            {
              ArrowDown: 0.18,
              PageDown: 0.85,
              ArrowUp: -0.18,
              PageUp: -0.85,
            } as Record<string, number>
          )[event.key];
      if (chapter && step) {
        const room =
          step > 0
            ? chapter.scrollHeight - chapter.clientHeight - chapter.scrollTop
            : chapter.scrollTop;
        if (room > 2) {
          event.preventDefault();
          chapter.scrollBy({
            top: step * chapter.clientHeight,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
          return;
        }
      }
      if (["ArrowDown", "PageDown"].includes(event.key) || (spaceScrolls && !event.shiftKey)) {
        event.preventDefault();
        move(1);
      } else if (["ArrowUp", "PageUp"].includes(event.key) || (spaceScrolls && event.shiftKey)) {
        event.preventDefault();
        move(-1);
      } else if (event.key === "Home") {
        event.preventDefault();
        navigateToChapter(chapterIds[0]);
      } else if (event.key === "End") {
        event.preventDefault();
        navigateToChapter(chapterIds[chapterIds.length - 1]);
      }
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element)?.closest<HTMLAnchorElement>("a[href^='#']");
      const id = link?.getAttribute("href")?.slice(1);
      if (!id || !chapterIds.includes(id)) return;
      event.preventDefault();
      navigateToChapter(id);
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
    };
  }, [activeIndex, chapterIds, isMobile, navigateToChapter]);

  useJourneyDriver(activeIndex, chapterIds.length, isMobile);

  return (
    <div className="portfolio-home">
      <ArcticBackground />
      <ForestScenes />
      <AudioDirector />
      <Navbar activeId={chapterIds[activeIndex]} />
      <div className="portfolio-global-companion">
        <ProfileOrbit onPull={handleNextChapter} />
      </div>
      <main className="portfolio-scroll" aria-label="Portfolio chapters">
        {orderedSections.map((key) => {
          const sectionContent = content[key];
          const chapterId = key === "hero" ? "home" : key;
          if (sectionContent) {
            return (
              <ChapterShell
                key={key}
                id={chapterId}
                active={chapterIds[activeIndex] === chapterId}
                isMobile={isMobile}
              >
                {sectionContent}
              </ChapterShell>
            );
          }

          const section = (sections as SiteSection[]).find(
            (item) => item.key === key && item.enabled && item.is_custom,
          );
          return section ? (
            <ChapterShell
              key={key}
              id={key}
              active={chapterIds[activeIndex] === key}
              isMobile={isMobile}
            >
              <CustomSection section={section} />
            </ChapterShell>
          ) : null;
        })}
        <ChapterShell id="outro" active={chapterIds[activeIndex] === "outro"} isMobile={isMobile}>
          <Outro />
        </ChapterShell>
      </main>
      <Footer />
      <ChapterNavigator
        activeId={chapterIds[activeIndex]}
        onNavigate={navigateToChapter}
        chapters={[
          ...orderedSections.map((key) => ({
            id: key === "hero" ? "home" : key,
            label:
              key === "hero"
                ? "Home"
                : ((sections as SiteSection[]).find((section) => section.key === key)?.label ??
                  (key === "stats" ? "Highlights" : key.charAt(0).toUpperCase() + key.slice(1))),
          })),
          { id: "outro", label: "Next chapter" },
        ]}
      />
    </div>
  );
}