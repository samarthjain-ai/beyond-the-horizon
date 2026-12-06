import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { certificationsQuery, participationsQuery } from "@/lib/queries";
import { Reveal } from "@/components/motion/Reveal";
import { staggerDelay } from "@/lib/motion";
import { Award, Search, ExternalLink, Download } from "lucide-react";
import { SectionHeader } from "./About";

export function Achievements() {
  const [tab, setTab] = useState<"certs" | "part">("certs");
  return (
    <section id="achievements" className="py-20">
      <div className="container-wide">
        <SectionHeader eyebrow="Achievements" title="Certifications & Participation" />
        <div className="mt-8 flex justify-center">
          <div className="glass rounded-full p-1 inline-flex">
            {(["certs", "part"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-4 py-2 rounded-full text-sm transition-all ${
                  tab === t
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t === "certs" ? "Certifications" : "Participation"}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10">{tab === "certs" ? <CertsPane /> : <PartPane />}</div>
      </div>
    </section>
  );
}

function CertsPane() {
  const { data: items = [] } = useQuery(certificationsQuery);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = useMemo(
    () => ["All", ...Array.from(new Set(items.map((i) => i.category)))],
    [items],
  );
  const filtered = items
    .filter((i) => i.published)
    .filter((i) => (cat === "All" ? true : i.category === cat))
    .filter((i) => (q ? (i.title + i.organization).toLowerCase().includes(q.toLowerCase()) : true));

  return (
    <>
      <FilterBar q={q} setQ={setQ} cat={cat} setCat={setCat} cats={cats} />
      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((c, i) => (
          <Reveal delay={staggerDelay(i)} key={c.id} className="h-full">
            <div data-hover-sound className="glass h-full rounded-2xl p-5 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
              <div className="aspect-[16/10] rounded-xl bg-gradient-to-br from-primary/20 to-secondary/10 mb-4 grid place-items-center overflow-hidden">
                {c.image_url ? (
                  <img src={c.image_url} alt={c.title} className="h-full w-full object-cover" />
                ) : (
                  <Award className="size-10 text-primary/60" />
                )}
              </div>
              <div className="text-sm text-primary font-medium">{c.organization}</div>
              <h4 className="font-display font-semibold text-base mt-1 line-clamp-2">{c.title}</h4>
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {c.issued_on
                    ? new Date(c.issued_on).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                      })
                    : ""}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-accent/40">{c.category}</span>
              </div>
              {(c.verify_url || c.file_url) && (
                <div className="mt-4 flex gap-2">
                  {c.verify_url && (
                    <a
                      href={c.verify_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg glass hover:text-primary"
                    >
                      <ExternalLink className="size-3" /> View
                    </a>
                  )}
                  {c.file_url && (
                    <a
                      href={c.file_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg glass hover:text-primary"
                    >
                      <Download className="size-3" /> Download
                    </a>
                  )}
                </div>
              )}
            </div>
          </Reveal>
        ))}
      </div>
    </>
  );
}

function PartPane() {
  const { data: items = [] } = useQuery(participationsQuery);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const cats = useMemo(
    () => ["All", ...Array.from(new Set(items.map((i) => i.category)))],
    [items],
  );
  const filtered = items
    .filter((i) => i.published)
    .filter((i) => (cat === "All" ? true : i.category === cat))
    .filter((i) => (q ? (i.title + i.organizer).toLowerCase().includes(q.toLowerCase()) : true));
  return (
    <>
      <FilterBar q={q} setQ={setQ} cat={cat} setCat={setCat} cats={cats} />
      <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p, i) => (
          <Reveal delay={staggerDelay(i)} key={p.id} className="h-full">
            <div data-hover-sound className="glass h-full rounded-2xl p-5 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10">
              <div className="aspect-[16/10] rounded-xl bg-gradient-to-br from-secondary/20 to-primary/10 mb-4 grid place-items-center overflow-hidden">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />
                ) : (
                  <Award className="size-10 text-primary/60" />
                )}
              </div>
              <div className="text-sm text-primary font-medium">{p.organizer}</div>
              <h4 className="font-display font-semibold text-base mt-1 line-clamp-2">{p.title}</h4>
              {p.description && (
                <p className="mt-2 text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                  {p.description}
                </p>
              )}
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {p.event_date
                    ? new Date(p.event_date).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                      })
                    : ""}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-accent/40">{p.category}</span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </>
  );
}

function FilterBar({
  q,
  setQ,
  cat,
  setCat,
  cats,
}: {
  q: string;
  setQ: (v: string) => void;
  cat: string;
  setCat: (v: string) => void;
  cats: string[];
}) {
  return (
    <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
      <div className="flex flex-wrap gap-2">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`px-3 py-1.5 rounded-full text-xs transition-all ${
              cat === c ? "bg-primary text-primary-foreground" : "glass hover:text-primary"
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search…"
          className="glass h-9 pl-9 pr-3 rounded-lg outline-none focus:ring-2 ring-primary/40 text-sm w-full md:w-56"
        />
      </div>
    </div>
  );
}