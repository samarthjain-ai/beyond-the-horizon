import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { galleryQuery } from "@/lib/queries";
import { SectionHeader } from "./About";
import { QueryState } from "@/components/site/QueryState";
import { Reveal } from "@/components/motion/Reveal";
import { hoverLift, overlayTransition, staggerDelay, tapPress } from "@/lib/motion";

export function Gallery() {
  const { data: items = [], isLoading, error, refetch } = useQuery(galleryQuery);
  const [active, setActive] = useState<{ image_url: string; title: string | null } | null>(null);

  return (
    <section id="gallery" className="py-20">
      <div className="container-wide">
        <SectionHeader
          eyebrow="Gallery"
          title="Moments from the journey"
          kicker="Hackathons, workshops, events and community."
        />
        {(isLoading || error || items.length === 0) && (
          <div className="mt-10 glass mx-auto max-w-2xl rounded-2xl p-8 text-center">
            <QueryState
              loading={isLoading}
              error={error}
              empty="Gallery highlights will appear here when images are added."
              onRetry={() => void refetch()}
            />
          </div>
        )}
        <div className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
          {!isLoading &&
            !error &&
            items.map((g, i) => (
              <Reveal key={g.id} delay={staggerDelay(i % 6)} className="mb-5 break-inside-avoid">
                <motion.button
                  onClick={() => setActive({ image_url: g.image_url, title: g.title })}
                  whileHover={hoverLift}
                  whileTap={tapPress}
                  className="glass block w-full overflow-hidden rounded-2xl p-2 text-left transition-shadow duration-300 hover:shadow-xl hover:shadow-primary/10"
                >
                  <img
                    src={g.image_url}
                    alt={g.title ?? "Gallery image"}
                    loading="lazy"
                    className="w-full rounded-xl object-cover transition-transform duration-500 hover:scale-[1.03]"
                  />
                  {(g.title || g.caption) && (
                    <div className="px-2 py-3">
                      {g.title && <p className="font-display text-sm font-semibold">{g.title}</p>}
                      {g.caption && <p className="text-xs text-muted-foreground">{g.caption}</p>}
                    </div>
                  )}
                </motion.button>
              </Reveal>
            ))}
        </div>
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={overlayTransition}
            onClick={() => setActive(null)}
            className="fixed inset-0 z-[200] grid place-items-center bg-background/80 p-4 backdrop-blur-md"
          >
            <button
              onClick={() => setActive(null)}
              aria-label="Close image"
              className="glass absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full"
            >
              <X className="size-4" />
            </button>
            <motion.img
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={overlayTransition}
              src={active.image_url}
              alt={active.title ?? "Gallery image"}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}