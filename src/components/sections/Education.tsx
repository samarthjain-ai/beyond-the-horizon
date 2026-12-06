import { useQuery } from "@tanstack/react-query";
import { educationQuery } from "@/lib/queries";
import { Reveal } from "@/components/motion/Reveal";
import { staggerDelay } from "@/lib/motion";
import { GraduationCap } from "lucide-react";
import { SectionHeader } from "./About";

export function Education() {
  const { data: items = [] } = useQuery(educationQuery);
  return (
    <section id="education" className="py-20">
      <div className="container-wide">
        <SectionHeader eyebrow="Education" title="Academic journey" />
        <div className="mt-12 relative max-w-3xl mx-auto">
          <div className="absolute left-6 top-0 bottom-0 w-px bg-gradient-to-b from-primary via-secondary to-transparent" />
          <div className="space-y-8">
            {items.map((e, i) => (
              <Reveal delay={staggerDelay(i)} key={e.id} className="relative pl-16">
                <div className="absolute left-2 top-1 grid place-items-center h-9 w-9 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                  <GraduationCap className="size-4" />
                </div>
                <div className="glass rounded-2xl p-6">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <h3 className="font-display font-semibold text-xl sm:text-2xl">{e.degree}</h3>
                    <span className="text-sm text-muted-foreground">
                      {formatRange(e.start_date, e.end_date)}
                    </span>
                  </div>
                  <p className="text-primary text-base mt-1 font-medium">{e.institution}</p>
                  {e.field && <p className="text-sm text-muted-foreground mt-0.5">{e.field}</p>}
                  {e.description && (
                    <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {e.description}
                    </p>
                  )}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function formatRange(start?: string | null, end?: string | null) {
  const fmt = (d?: string | null) => (d ? new Date(d).getFullYear() : "Present");
  if (!start && !end) return "";
  return `${fmt(start)} — ${fmt(end)}`;
}