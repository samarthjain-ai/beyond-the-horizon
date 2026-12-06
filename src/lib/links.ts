/**
 * Turns a stored contact/social value into a safe, clickable href.
 * Values come from the admin panel, so they may be missing a scheme
 * ("linkedin.com/in/name"), be a bare email address, or be unsafe ("javascript:...").
 * Returns null when the value cannot be turned into a usable link.
 */
export type LinkProps = {
  href: string;
  external: boolean;
};

const EMAIL_RE = /^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/;

export function toMailto(value: string | null | undefined): string | null {
  const raw = (value ?? "").trim().replace(/^mailto:/i, "");
  return EMAIL_RE.test(raw) ? `mailto:${raw}` : null;
}

export function toLinkProps(
  value: string | null | undefined,
  icon?: string | null,
): LinkProps | null {
  const raw = (value ?? "").trim();
  if (!raw) return null;

  if (/^mailto:/i.test(raw) || icon === "mail" || EMAIL_RE.test(raw)) {
    const mailto = toMailto(raw);
    return mailto ? { href: mailto, external: false } : null;
  }
  if (/^tel:/i.test(raw)) return { href: raw, external: false };
  if (/^https?:\/\//i.test(raw)) return { href: raw, external: true };
  // Any other explicit scheme (javascript:, data:, ...) is rejected.
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[^/]+:\d+(\/|$)/.test(raw)) return null;
  // Scheme-less value such as "linkedin.com/in/name": without this it resolves
  // relative to the portfolio's own URL and opens the wrong page.
  return { href: `https://${raw.replace(/^\/+/, "")}`, external: true };
}

/** Anchor attributes for a LinkProps result: new tab + hardened rel for external links only. */
export function anchorAttrs(link: LinkProps) {
  return link.external
    ? { href: link.href, target: "_blank", rel: "noopener noreferrer" }
    : { href: link.href };
}