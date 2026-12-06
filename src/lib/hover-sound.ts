/**
 * When the crystal chime plays. One delegated set of listeners on `document`; no per-element
 * handlers, so nothing to clean up per component and no duplicate listeners.
 *
 * Plays for:   links, buttons, tabs, switches, summaries, anything marked data-hover-sound,
 *              anything the page styles as clickable (cursor: pointer), and the site's glass
 *              cards and labels (project, achievement, experience, education, journey, deck,
 *              tech labels...), when the mouse or pen ENTERS them; when a tap lands on them
 *              (touch has no hover); and when keyboard focus reaches them (:focus-visible).
 * Never for:   plain text, backgrounds, big layout panels, images, form fields, the character
 *              layers, elements marked data-no-hover-sound, disabled controls.
 * Calm:        once per element entered (not while the pointer rests or wiggles inside it),
 *              at most one chime per 180 ms, and silent for ~0.45 s after any scrolling or
 *              chapter change, because elements sliding under a still pointer are not hovers.
 */
const INTERACTIVE =
  'a[href], button, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], summary, [data-hover-sound]';
const EXCLUDED =
  ':disabled, [aria-disabled="true"], [data-no-hover-sound], input, textarea, select, .portfolio-global-companion, .fluppy-layer';
/** Cards and labels that react to hover but are not links or buttons. */
const CARD = '.glass, .glass-strong, .tech-label-inner, .tech-label-outer, [class*="card"]';
/** A card is a card, not a page-sized panel. */
const CARD_MAX_AREA = 0.22;

const COOLDOWN_MS = 180;
const SCROLL_QUIET_MS = 450;
const CHAPTER_QUIET_MS = 700;
const TAP_MAX_MOVE = 10;
const TAP_MAX_MS = 500;

export type HoverSoundOptions = {
  /** Is sound allowed right now? (master on, hover sounds on, volume above zero) */
  canPlay: () => boolean;
  play: () => void;
  now?: () => number;
};

function interactiveTarget(event: Event): Element | null {
  const node = event.target;
  if (!(node instanceof Element)) return null;
  const el = node.closest(INTERACTIVE) ?? pointerAncestor(node) ?? cardAncestor(node);
  if (!el || el.closest(EXCLUDED)) return null;
  return el;
}

/** Something the page itself shows as clickable (for example a div with an onClick). */
function pointerAncestor(node: Element): Element | null {
  let el: Element | null = node;
  for (let depth = 0; el && depth < 6 && el !== document.body; depth++, el = el.parentElement) {
    if (window.getComputedStyle(el).cursor === "pointer") return el;
  }
  return null;
}

function cardAncestor(node: Element): Element | null {
  const card = node.closest(CARD);
  if (!card) return null;
  const box = card.getBoundingClientRect();
  const limit = window.innerWidth * window.innerHeight * CARD_MAX_AREA;
  return box.width * box.height <= limit ? card : null;
}

/** Attach the listeners. Returns a function that removes every one of them. */
export function attachHoverSounds({ canPlay, play, now = () => performance.now() }: HoverSoundOptions) {
  let lastPlayed = -Infinity;
  let quietUntil = 0;
  let current: Element | null = null; // the interactive element the pointer or focus is on
  let tap: { id: number; x: number; y: number; at: number; el: Element } | null = null;

  const attempt = () => {
    const t = now();
    if (document.hidden || t < quietUntil || t - lastPlayed < COOLDOWN_MS || !canPlay()) return;
    lastPlayed = t;
    play();
  };

  const onOver = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    const el = interactiveTarget(event);
    if (el === current) return;
    current = el;
    if (el) attempt();
  };
  const onOut = (event: PointerEvent) => {
    if (event.relatedTarget === null) current = null; // left the window
  };
  const onFocusIn = (event: FocusEvent) => {
    const el = interactiveTarget(event);
    if (!el || el === current) return;
    let visible = false;
    try {
      visible = el.matches(":focus-visible"); // keyboard focus only, not mouse clicks
    } catch {
      /* very old browsers: stay silent */
    }
    if (!visible) return;
    current = el;
    attempt();
  };
  const onDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    const el = interactiveTarget(event);
    tap = el ? { id: event.pointerId, x: event.clientX, y: event.clientY, at: now(), el } : null;
  };
  const onUp = (event: PointerEvent) => {
    const start = tap;
    tap = null;
    if (!start || start.id !== event.pointerId) return;
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
    if (moved <= TAP_MAX_MOVE && now() - start.at <= TAP_MAX_MS && interactiveTarget(event) === start.el) {
      attempt();
    }
  };
  const onCancel = () => {
    tap = null;
  };
  const onScrolling = () => {
    quietUntil = now() + SCROLL_QUIET_MS;
  };
  const onChapter = () => {
    quietUntil = now() + CHAPTER_QUIET_MS;
  };

  const passive = { passive: true } as const;
  document.addEventListener("pointerover", onOver, passive);
  document.addEventListener("pointerout", onOut, passive);
  document.addEventListener("focusin", onFocusIn);
  document.addEventListener("pointerdown", onDown, passive);
  document.addEventListener("pointerup", onUp, passive);
  document.addEventListener("pointercancel", onCancel, passive);
  window.addEventListener("wheel", onScrolling, passive);
  window.addEventListener("scroll", onScrolling, { capture: true, passive: true });
  window.addEventListener("portfolio:chapter", onChapter);

  return () => {
    document.removeEventListener("pointerover", onOver);
    document.removeEventListener("pointerout", onOut);
    document.removeEventListener("focusin", onFocusIn);
    document.removeEventListener("pointerdown", onDown);
    document.removeEventListener("pointerup", onUp);
    document.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("wheel", onScrolling);
    window.removeEventListener("scroll", onScrolling, { capture: true });
    window.removeEventListener("portfolio:chapter", onChapter);
  };
}