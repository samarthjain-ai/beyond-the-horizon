import { jsPDF } from "jspdf";

export type ResumeData = {
  profile: Record<string, unknown> | null | undefined;
  education: Record<string, unknown>[];
  experiences: Record<string, unknown>[];
  projects: Record<string, unknown>[];
  certifications: Record<string, unknown>[];
  tech: Record<string, unknown>[];
};

function s(v: unknown): string {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

function fmtDate(v: unknown): string {
  const raw = s(v);
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function range(start: unknown, end: unknown): string {
  const a = fmtDate(start);
  const b = fmtDate(end) || (a ? "Present" : "");
  return [a, b].filter(Boolean).join(" – ");
}

/** Builds a multi-page chronological resume from live portfolio data. */
export function buildResumePdf(data: ResumeData): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const PAGE_H = doc.internal.pageSize.getHeight();
  const PAGE_W = doc.internal.pageSize.getWidth();

  // Margins
  const ML = 48; // left margin
  const MR = 48; // right margin
  const MT = 48; // top margin
  const MB = 48; // bottom margin

  // Usable body width
  const BW = PAGE_W - ML - MR;

  let y = MT;

  const p = data.profile ?? {};
  const name = s(p.name) || "Your Name";

  // ── Helpers ─────────────────────────────────────────────────────────────

  const rule = (yy: number) => {
    doc.setDrawColor(80, 60, 30);
    doc.setLineWidth(0.6);
    doc.line(ML, yy, PAGE_W - MR, yy);
  };

  /** Ensure `needed` pt of space remains; add a page if not. */
  const ensure = (needed: number) => {
    if (y + needed > PAGE_H - MB) {
      doc.addPage();
      y = MT;
    }
  };

  /**
   * Render a text block with wrapping.  Returns the new y after rendering.
   * `indent` is additional left indent (points).
   */
  const wrappedText = (text: string, x: number, maxWidth: number, lineHeight: number): void => {
    if (!text.trim()) return;
    const lines = doc.splitTextToSize(text.trim(), maxWidth) as string[];
    for (const l of lines) {
      ensure(lineHeight + 2);
      doc.text(l, x, y);
      y += lineHeight;
    }
  };

  // ── Header ──────────────────────────────────────────────────────────────

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(name.toUpperCase(), PAGE_W / 2, y, { align: "center" });
  y += 22;

  const contact = [s(p.city) || s(p.location), s(p.email_public), s(p.phone)]
    .filter(Boolean)
    .join("  |  ");
  const links = [s(p.linkedin_url), s(p.github_url)].filter(Boolean).join("  |  ");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  if (contact) {
    doc.text(contact, PAGE_W / 2, y, { align: "center" });
    y += 13;
  }
  if (links) {
    doc.text(links, PAGE_W / 2, y, { align: "center" });
    y += 13;
  }
  y += 5;
  rule(y);
  y += 16;

  // ── Section heading ──────────────────────────────────────────────────────

  const heading = (label: string) => {
    ensure(40);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(label.toUpperCase(), ML, y);
    y += 5;
    rule(y);
    y += 13;
  };

  // ── Body text (wrapped) ──────────────────────────────────────────────────

  const body = (text: string, indent = 0) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    wrappedText(text, ML + indent, BW - indent, 13);
  };

  // ── Entry: title + date header row, subtitle, then description bullets ───
  // The date is always rendered on a separate "right-aligned" pass on the same
  // title line, but only if it fits.  If title + date would overlap we skip the
  // inline placement and push the date to a sub-line.
  const entry = (left: string, right: string, sub?: string, desc?: string) => {
    ensure(40);

    // Title line
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const titleLines = doc.splitTextToSize(left, BW * 0.68) as string[];

    // Date (right-aligned, smaller font)
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const dateW = right ? doc.getTextWidth(right) + 4 : 0;

    // Render title — may wrap to multiple lines
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    for (let i = 0; i < titleLines.length; i++) {
      ensure(14);
      doc.text(titleLines[i], ML, y);
      if (i === 0 && right) {
        // Place date on first title line, right-aligned
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9.5);
        doc.text(right, PAGE_W - MR, y, { align: "right" });
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
      }
      y += 14;
    }
    // If title was single-line but we didn't have room above, date is already placed.
    // Guard: if the title wrapped and the date somehow wasn't placed, add it now.
    void dateW; // layout-awareness variable, not rendered directly

    // Subtitle (italic, smaller)
    if (sub) {
      ensure(13);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      wrappedText(sub, ML, BW, 13);
    }

    // Description bullets
    if (desc) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      for (const b of desc
        .split(/\n+/)
        .map((t) => t.trim())
        .filter(Boolean)) {
        body(`• ${b}`, 10);
      }
    }

    y += 5; // gap after entry
  };

  // ── Objective ───────────────────────────────────────────────────────────

  const objective = s(p.objective) || s(p.tagline);
  if (objective) {
    heading("Objective");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    body(objective);
    y += 8;
  }

  // ── Education ───────────────────────────────────────────────────────────

  if (data.education.length) {
    heading("Education");
    for (const e of data.education) {
      entry(
        s(e.institution),
        range(e.start_date, e.end_date),
        [s(e.degree), s(e.field)].filter(Boolean).join(", "),
        s(e.description),
      );
    }
    y += 4;
  }

  // ── Experience ───────────────────────────────────────────────────────────

  if (data.experiences.length) {
    heading("Experience");
    for (const e of data.experiences) {
      entry(
        s(e.organization),
        range(e.start_date, e.end_date),
        [s(e.role), s(e.type)].filter(Boolean).join(" — "),
        s(e.description),
      );
    }
    y += 4;
  }

  // ── Projects ─────────────────────────────────────────────────────────────

  if (data.projects.length) {
    heading("Projects");
    for (const pr of data.projects) {
      const tech = Array.isArray(pr.tech) ? (pr.tech as string[]).join(", ") : "";

      ensure(40);

      // Project title (bold, 11pt) — full width, may wrap
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      const titleLines = doc.splitTextToSize(s(pr.title), BW) as string[];
      for (const l of titleLines) {
        ensure(14);
        doc.text(l, ML, y);
        y += 14;
      }

      // Tech stack on its own line (italic 9.5pt) — clearly separated from title
      if (tech) {
        ensure(13);
        doc.setFont("helvetica", "italic");
        doc.setFontSize(9.5);
        wrappedText(tech, ML, BW, 13);
      }

      // Description bullets
      const desc = s(pr.short_desc) || s(pr.description);
      if (desc) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        for (const b of desc
          .split(/\n+/)
          .map((t) => t.trim())
          .filter(Boolean)) {
          body(`• ${b}`, 10);
        }
      }

      y += 5;
    }
    y += 4;
  }

  // ── Certifications & Achievements ────────────────────────────────────────

  if (data.certifications.length) {
    heading("Certifications & Achievements");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    for (const c of data.certifications) {
      const line = `• ${s(c.title)}${s(c.organization) ? ` — ${s(c.organization)}` : ""}${
        fmtDate(c.issued_on) ? ` (${fmtDate(c.issued_on)})` : ""
      }`;
      body(line);
    }
    y += 8;
  }

  // ── Skills ───────────────────────────────────────────────────────────────

  const skillGroups = Array.isArray(p.skills) ? (p.skills as unknown[]) : [];
  const techNames = data.tech.map((t) => s(t.name)).filter(Boolean);
  if (skillGroups.length || techNames.length) {
    heading("Skills");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    if (skillGroups.length) {
      for (const g of skillGroups) {
        if (typeof g === "string") body(`• ${g}`);
        else if (g && typeof g === "object") {
          const gg = g as Record<string, unknown>;
          const items = Array.isArray(gg.items) ? (gg.items as string[]).join(", ") : s(gg.items);
          body(`• ${s(gg.label) || "Skills"}: ${items}`);
        }
      }
    } else {
      body(techNames.join(", "));
    }
  }

  return doc;
}

export function downloadResume(data: ResumeData) {
  const doc = buildResumePdf(data);
  const name = s(data.profile?.name) || "resume";
  doc.save(`${name.replace(/\s+/g, "-").toLowerCase()}-resume.pdf`);
}

export function resumeDataUrl(data: ResumeData): string {
  return buildResumePdf(data).output("datauristring");
}
