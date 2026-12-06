import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

/**
 * Wraps one homepage chapter. Tells descendants whether their chapter is the one
 * on screen, which scroll container to observe, and a `visit` counter so each
 * arrival plays one calm entrance.
 */
type ChapterState = {
  active: boolean;
  visit: number;
  root: HTMLElement | null;
};

const ChapterContext = createContext<ChapterState>({ active: true, visit: 1, root: null });

export function useChapter() {
  return useContext(ChapterContext);
}

type ChapterShellProps = {
  id: string;
  active: boolean;
  isMobile: boolean;
  children: ReactNode;
};

export function ChapterShell({ id, active, isMobile, children }: ChapterShellProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [visit, setVisit] = useState(active ? 1 : 0);
  const wasActive = useRef(active);

  useEffect(() => {
    if (active && !wasActive.current) setVisit((v) => v + 1);
    wasActive.current = active;
  }, [active]);

  // Mobile uses native page scrolling: observe the viewport and reveal once.
  // Memoised: a fresh object on every render re-rendered every section whenever the
  // active chapter changed while scrolling on a phone.
  const value = useMemo<ChapterState>(
    () => (isMobile ? { active: true, visit: 1, root: null } : { active, visit, root }),
    [isMobile, active, visit, root],
  );

  return (
    <div
      className={`portfolio-chapter ${!isMobile && active ? "is-active" : ""}`}
      data-chapter={id}
      aria-hidden={!isMobile && !active}
      inert={!isMobile && !active ? true : undefined}
      tabIndex={isMobile || active ? -1 : undefined}
      ref={setRoot}
    >
      <ChapterContext.Provider value={value}>{children}</ChapterContext.Provider>
    </div>
  );
}