import { useQuery } from "@tanstack/react-query";
import { journeyQuery } from "@/lib/queries";
import { Reveal } from "@/components/motion/Reveal";
import { Sparkles } from "lucide-react";
import { SectionHeader } from "./About";
import { QueryState } from "@/components/site/QueryState";

export function Journey() {
  const { data: items = [], isLoading, error, refetch } = useQuery(journeyQuery);
  return (
    <section id="journey" className="py-20">
      <div className="container-wide">
        <SectionHeader eyebrow="Journey" title="From first script to shipping AI" />
        <div className="mt-12 relative max-w-3xl mx-auto">
          <QueryState loading={isLoading} error={error} onRetry={() => void refetch()} />
          {!isLoading && !error && !items.length && (
            <div className="glass relative z-10 mx-auto max-w-2xl rounded-2xl p-8 text-center">
              <p className="font-display text-lg">From learning to building.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                This chapter will trace the milestones behind the work as the portfolio archive
                grows.
              </p>
            </div>
          )}
          {/* Vertical spine */}
          <div className="absolute left-5 md:left-1/2 md:-translate-x-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-primary via-secondary to-transparent" />
          <div className="space-y-8 pl-14 md:pl-0">
            {items.map((m, i) => {
              const isLeft = i % 2 === 0;
              return (
                <Reveal
                  key={m.id}
                  className="relative flex items-start gap-0 md:grid md:grid-cols-[1fr_2.5rem_1fr]"
                >
                  {/* Left cell — content on even, spacer on odd */}
                  <div className="hidden md:block">
                    {isLeft && (
                      <div className="glass rounded-2xl p-6 mr-6 text-right overflow-hidden">
                        {(m as { image_url?: string | null }).image_url && (
                          <div className="mb-4 overflow-hidden rounded-xl aspect-video bg-muted">
                            <img
                              src={(m as { image_url?: string | null }).image_url!}
                              alt={m.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <h3 className="font-display font-semibold text-lg sm:text-xl">{m.title}</h3>
                        {m.milestone_date && (
                          <p className="text-sm text-primary mt-1 font-medium">
                            {new Date(m.milestone_date).getFullYear()}
                          </p>
                        )}
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                          {m.description}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Center node */}
                  <div className="hidden md:grid place-items-center flex-shrink-0">
                    <div className="grid place-items-center h-10 w-10 rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 glow-ring">
                      <Sparkles className="size-4" />
                    </div>
                  </div>

                  {/* Right cell — content on odd, spacer on even */}
                  <div className="hidden md:block">
                    {!isLeft && (
                      <div className="glass rounded-2xl p-6 ml-6 overflow-hidden">
                        {(m as { image_url?: string | null }).image_url && (
                          <div className="mb-4 overflow-hidden rounded-xl aspect-video bg-muted">
                            <img
                              src={(m as { image_url?: string | null }).image_url!}
                              alt={m.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <h3 className="font-display font-semibold text-lg sm:text-xl">{m.title}</h3>
                        {m.milestone_date && (
                          <p className="text-sm text-primary mt-1 font-medium">
                            {new Date(m.milestone_date).getFullYear()}
                          </p>
                        )}
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                          {m.description}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Mobile: single column node + card */}
                  <div className="md:hidden absolute -left-9 top-3 grid place-items-center h-8 w-8 rounded-full bg-primary text-primary-foreground shadow-md glow-ring">
                    <Sparkles className="size-3" />
                  </div>
                  <div className="md:hidden glass rounded-2xl p-5 w-full overflow-hidden">
                    {(m as { image_url?: string | null }).image_url && (
                      <div className="mb-4 overflow-hidden rounded-xl aspect-video bg-muted">
                        <img
                          src={(m as { image_url?: string | null }).image_url!}
                          alt={m.title}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <h3 className="font-display font-semibold text-base sm:text-lg">{m.title}</h3>
                    {m.milestone_date && (
                      <p className="text-sm text-primary mt-1 font-medium">
                        {new Date(m.milestone_date).getFullYear()}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                      {m.description}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}