import { Reveal } from "@/components/motion/Reveal";
import { Compass, RefreshCw, Send } from "lucide-react";

/**
 * Closing "end of the journey" moment: the glass panel and the next-step invitation,
 * sitting directly on the shared day/night scene.
 */
export function Outro() {
  return (
    <section id="outro" className="relative flex min-h-full items-center py-24">
      <div className="container-wide relative text-center">
        <Reveal className="glass mx-auto max-w-2xl rounded-3xl p-10">
          <Compass className="mx-auto mb-4 size-7 text-primary animate-float-slow" />
          <h2 className="font-display text-3xl sm:text-4xl">Thanks for exploring my journey.</h2>
          <p className="mt-4 text-muted-foreground">What's next?</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="#home"
              className="inline-flex h-12 items-center gap-2 px-6 pixel-btn glass text-primary"
            >
              <RefreshCw className="size-4" /> Explore Again
            </a>
            <a
              href="#contact"
              className="inline-flex h-12 items-center gap-2 px-6 pixel-btn btn-gradient"
            >
              <Send className="size-4" /> Let's Connect
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}