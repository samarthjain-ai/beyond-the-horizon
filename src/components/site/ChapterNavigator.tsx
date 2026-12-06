import { Command, Compass, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ResumeButton } from "./ResumeButton";

type Chapter = { id: string; label: string };

export function ChapterNavigator({
  chapters,
  activeId,
  onNavigate,
}: {
  chapters: Chapter[];
  activeId: string;
  onNavigate: (id: string) => void;
}) {
  const active = activeId;
  const [menuOpen, setMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const commandTriggerRef = useRef<HTMLButtonElement>(null);
  const commandPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (commandOpen) {
      commandPanelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    } else if (document.activeElement?.closest(".command-panel")) {
      commandTriggerRef.current?.focus();
    }
  }, [commandOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((open) => !open);
        return;
      }
      if (
        event.key === "/" &&
        !["INPUT", "TEXTAREA"].includes((event.target as HTMLElement)?.tagName)
      ) {
        event.preventDefault();
        setCommandOpen(true);
        return;
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setMenuOpen(false);
        return;
      }
      if (commandOpen && ["Tab", "ArrowDown", "ArrowUp"].includes(event.key)) {
        const focusable = Array.from(
          commandPanelRef.current?.querySelectorAll<HTMLElement>("button, a") ?? [],
        );
        if (focusable.length === 0) return;
        const current = focusable.indexOf(document.activeElement as HTMLElement);
        const backwards = event.shiftKey || event.key === "ArrowUp";
        const next = backwards
          ? (current - 1 + focusable.length) % focusable.length
          : (current + 1) % focusable.length;
        event.preventDefault();
        focusable[next]?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen]);

  function selectChapter(id?: string) {
    if (!id) return;
    onNavigate(id);
    setMenuOpen(false);
    setCommandOpen(false);
  }

  return (
    <>
      <aside className="chapter-progress" aria-label="Portfolio chapters">
        {chapters.map((chapter, index) => (
          <button
            key={chapter.id}
            type="button"
            className={`chapter-progress__item ${active === chapter.id ? "is-active" : ""}`}
            onClick={() => selectChapter(chapter.id)}
            aria-label={`Go to ${chapter.label}`}
            aria-current={active === chapter.id ? "step" : undefined}
          >
            <span>{String(index + 1).padStart(2, "0")}</span>
            <strong>{chapter.label}</strong>
          </button>
        ))}
      </aside>

      <div className="chapter-tools">
        <button
          type="button"
          className="chapter-tool-button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label="Open chapter menu"
        >
          {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          <span>Chapters</span>
        </button>
        <button
          type="button"
          className="chapter-tool-button hidden sm:inline-flex"
          onClick={() => setCommandOpen(true)}
          aria-label="Open command palette"
          ref={commandTriggerRef}
        >
          <Command className="size-4" />
          <span>⌘K</span>
        </button>
      </div>

      {menuOpen && (
        <nav className="chapter-menu" aria-label="Chapter menu">
          {chapters.map((chapter, index) => (
            <button key={chapter.id} type="button" onClick={() => selectChapter(chapter.id)}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {chapter.label}
            </button>
          ))}
        </nav>
      )}

      {commandOpen && (
        <div className="command-backdrop" role="presentation" onClick={() => setCommandOpen(false)}>
          <div
            className="command-panel"
            ref={commandPanelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Portfolio commands"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="command-panel__header">
              <Command className="size-4 text-primary" />
              <span>Jump to a chapter</span>
              <button
                type="button"
                onClick={() => setCommandOpen(false)}
                aria-label="Close command palette"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="command-panel__actions">
              {chapters.map((chapter) => (
                <button key={chapter.id} type="button" onClick={() => selectChapter(chapter.id)}>
                  <Compass className="size-4 text-primary" />
                  {chapter.label}
                </button>
              ))}
              <ResumeButton label="Download resume" className="command-panel__resume" />
            </div>
            <p className="command-panel__hint">
              Use ↑ ↓ to browse · Enter to select · Esc to close
            </p>
          </div>
        </div>
      )}
    </>
  );
}