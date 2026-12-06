import { Reveal } from "@/components/motion/Reveal";
import { SectionHeader } from "@/components/sections/About";

export type SiteSection = {
  id: string;
  key: string;
  label: string;
  enabled: boolean;
  sort_order: number;
  is_custom: boolean;
  layout: string;
  title: string;
  body: string;
  image_url: string | null;
};

/** Renders a user-created section from the editor. */
export function CustomSection({ section }: { section: SiteSection }) {
  const paragraphs = (section.body || "").split(/\n{2,}/).filter(Boolean);

  return (
    <section id={section.key} className="py-20">
      <div className="container-wide">
        <SectionHeader eyebrow={section.label} title={section.title || section.label} />

        <Reveal className="mt-10">
          {section.layout === "cards" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paragraphs.map((p, i) => (
                <div key={i} className="pixel-panel p-6 hover-wiggle">
                  <div className="font-display text-[10px] text-primary mb-3">
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{p}</p>
                </div>
              ))}
            </div>
          ) : section.layout === "text-image" && section.image_url ? (
            <div className="grid gap-8 lg:grid-cols-2 items-center">
              <div className="pixel-panel p-6 md:p-8 space-y-4">
                {paragraphs.map((p, i) => (
                  <p key={i} className="leading-relaxed whitespace-pre-wrap">
                    {p}
                  </p>
                ))}
              </div>
              <img
                src={section.image_url}
                alt={section.title || section.label}
                loading="lazy"
                className="w-full object-cover pixel-panel pixelated"
              />
            </div>
          ) : (
            <div className="pixel-panel p-6 md:p-8 space-y-4 max-w-3xl mx-auto">
              {section.image_url && (
                <img
                  src={section.image_url}
                  alt={section.title || section.label}
                  loading="lazy"
                  className="w-full object-cover border-2 border-pixel-line pixelated"
                />
              )}
              {paragraphs.map((p, i) => (
                <p key={i} className="leading-relaxed whitespace-pre-wrap">
                  {p}
                </p>
              ))}
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}