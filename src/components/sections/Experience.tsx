import { useQuery } from "@tanstack/react-query";
import { experiencesQuery } from "@/lib/queries";
import { Reveal } from "@/components/motion/Reveal";
import { staggerDelay } from "@/lib/motion";
import { Briefcase } from "lucide-react";
import { SectionHeader } from "./About";
import { formatRange } from "./Education";
import { QueryState } from "@/components/site/QueryState";

export function Experience() {
  const { data: items = [], isLoading, error, refetch } = useQuery(experiencesQuery);
  return (
    <section id="experience" className="py-20">
      <div className="container-wide">
        <SectionHeader eyebrow="Experience" title="Roles & contributions" />
        <div className="mt-10 grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
          <div className="col-span-full">
            <QueryState loading={isLoading} error={error} onRetry={() => void refetch()} />
          </div>
          {!isLoading && !error && !items.length && (
            <div className="glass col-span-full mx-auto max-w-2xl rounded-2xl p-8 text-center">
              <p className="font-display text-lg">The next chapter is in progress.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Experience highlights will appear here as verified roles and contributions are
                published.
              </p>
            </div>
          )}
          {items.map((e, i) => (
            <Reveal delay={staggerDelay(i)} key={e.id} className="glass rounded-2xl p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="grid place-items-center h-10 w-10 rounded-xl bg-primary/20 text-primary">
                  <Briefcase className="size-5" />
                </div>
                <span className="text-xs text-muted-foreground">
                  {formatRange(e.start_date, e.end_date)}
                </span>
              </div>
              <h3 className="mt-4 font-display font-semibold text-xl">{e.role}</h3>
              <p className="text-primary text-base font-medium">{e.organization}</p>
              <p className="mt-1 text-xs text-muted-foreground uppercase tracking-widest">
                {e.type}
              </p>
              {e.description && (
                /* E3: max-height scrolling with visual fade indicator at bottom */
                <div className="relative mt-3">
                  <p className="max-h-36 overflow-y-auto pr-2 text-sm text-muted-foreground [mask-image:linear-gradient(to_bottom,black_70%,transparent_100%)] [overflow-y:auto]">
                    {e.description}
                  </p>
                </div>
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}