import { useQuery } from "@tanstack/react-query";
import { profileQuery, techStackQuery } from "@/lib/queries";
import { SectionHeader } from "./About";

export function TechOrbit() {
  const { data: tech = [] } = useQuery(techStackQuery);
  const { data: profile } = useQuery(profileQuery);
  const profileSkills = Array.isArray(profile?.skills)
    ? profile.skills
        .filter((skill): skill is string => typeof skill === "string")
        .map((name, index) => ({ id: `profile-${index}-${name}`, name, orbit_ring: 1 }))
    : [];
  const visibleTech = tech.length > 0 ? tech : profileSkills;
  // E7: if all items landed in one ring (e.g. all null → ring2), split them evenly
  const rawRing1 = visibleTech.filter((t) => t.orbit_ring === 1);
  const rawRing2 = visibleTech.filter((t) => t.orbit_ring !== 1);
  const ring1 =
    rawRing1.length === 0 && rawRing2.length > 0
      ? rawRing2.filter((_, i) => i % 2 === 0) // odd indices → ring 1
      : rawRing1;
  const ring2 =
    rawRing1.length === 0 && rawRing2.length > 0
      ? rawRing2.filter((_, i) => i % 2 !== 0) // even indices → ring 2
      : rawRing2;

  return (
    <section id="tech" className="py-20">
      <div className="container-wide">
        <SectionHeader eyebrow="Tech Stack" title="Tools that power the work" />
        {/* E7: clamp stage height so it fits the viewport without the rings spilling */}
        <div
          className="tech-orbit-stage relative mx-auto mt-12 aspect-square w-full max-w-xl overflow-visible"
          style={{ maxHeight: "min(80svh, 36rem)" }}
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/20 to-secondary/10 blur-3xl" />
          {/* rings */}
          <div className="absolute inset-8 rounded-full border border-dashed border-primary/30" />
          <div className="absolute inset-20 rounded-full border border-dashed border-secondary/30" />

          {/* center */}
          <div className="absolute inset-1/3 rounded-full glass grid place-items-center glow-ring">
            <div className="text-center">
              <div className="font-display font-bold text-2xl text-gradient">AI</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Center
              </div>
            </div>
          </div>

          {/* ring 1 */}
          <div className="tech-orbit-ring tech-orbit-ring--inner absolute inset-8 animate-orbit">
            {ring1.map((t, i, arr) => {
              const angle = (i / Math.max(arr.length, 1)) * 360;
              return (
                <div
                  key={t.id}
                  className="absolute top-1/2 left-1/2 h-0 w-0"
                  style={{
                    transform: `rotate(${angle}deg) translateX(var(--orbit-radius))`,
                  }}
                >
                  <div className="tech-label-inner -translate-x-1/2 -translate-y-1/2 grid h-14 w-20 max-w-[5rem] place-items-center rounded-2xl glass px-1 text-center font-mono text-[10px] leading-tight [overflow-wrap:anywhere]">
                    {t.name}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ring 2 */}
          <div className="tech-orbit-ring tech-orbit-ring--outer absolute inset-0 animate-orbit-reverse">
            {ring2.map((t, i, arr) => {
              const angle = (i / Math.max(arr.length, 1)) * 360;
              return (
                <div
                  key={t.id}
                  className="absolute top-1/2 left-1/2 h-0 w-0"
                  style={{
                    transform: `rotate(${angle}deg) translateX(var(--orbit-radius))`,
                  }}
                >
                  <div className="tech-label-outer -translate-x-1/2 -translate-y-1/2 grid h-12 w-16 max-w-[4rem] place-items-center rounded-xl glass px-1 text-center font-mono text-[10px] leading-tight [overflow-wrap:anywhere]">
                    {t.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap justify-center gap-2 md:hidden">
          {visibleTech.map((item) => (
            <span
              key={item.id}
              className="glass-strong rounded-full border border-glass-border px-3 py-2 text-xs font-mono"
            >
              {item.name}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}