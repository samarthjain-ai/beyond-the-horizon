import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { profileQuery, socialsQuery } from "@/lib/queries";
import { SectionHeader } from "./About";
import { Reveal } from "@/components/motion/Reveal";
import { staggerDelay } from "@/lib/motion";
import { anchorAttrs, toLinkProps, toMailto } from "@/lib/links";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Github, Linkedin, Instagram, Mail, MapPin, Send, Loader2 } from "lucide-react";
import type { ComponentType } from "react";
import { z } from "zod";

const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  github: Github,
  linkedin: Linkedin,
  instagram: Instagram,
  mail: Mail,
};

const schema = z.object({
  name: z.string().trim().min(1, "Name required").max(200),
  email: z.string().trim().email("Invalid email").max(320),
  subject: z.string().trim().max(200).optional().default(""),
  message: z.string().trim().min(1, "Message required").max(5000),
  hp: z.string().max(0).optional().default(""),
});

export function Contact() {
  const { data: profile } = useQuery(profileQuery);
  const { data: socials = [] } = useQuery(socialsQuery);
  const [submitting, setSubmitting] = useState(false);
  const displayedSocials = useMemo(() => {
    const profileLinks = [
      profile?.linkedin_url
        ? {
            id: "profile-linkedin",
            platform: "LinkedIn",
            icon: "linkedin",
            url: profile.linkedin_url,
          }
        : null,
      profile?.github_url
        ? { id: "profile-github", platform: "GitHub", icon: "github", url: profile.github_url }
        : null,
    ].filter((link): link is NonNullable<typeof link> => Boolean(link));
    const profilePlatforms = new Set(profileLinks.map((link) => link?.icon));

    return [...profileLinks, ...socials.filter((social) => !profilePlatforms.has(social.icon))];
  }, [profile?.github_url, profile?.linkedin_url, socials]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({
      name: fd.get("name"),
      email: fd.get("email"),
      subject: fd.get("subject") ?? "",
      message: fd.get("message"),
      hp: fd.get("hp") ?? "",
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    if (parsed.data.hp) return; // honeypot
    setSubmitting(true);
    const { error } = await supabase.from("contact_messages").insert({
      name: parsed.data.name,
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });
    setSubmitting(false);
    if (error) {
      toast.error("Couldn't send. Try again.");
      return;
    }
    toast.success("Message sent!");
    (e.target as HTMLFormElement).reset();
  }

  return (
    <section id="contact" className="py-10 md:py-14">
      <div className="container-wide">
        <SectionHeader eyebrow="Contact" title="Let's build something together" />
        <div className="mt-8 grid items-start lg:grid-cols-[1fr_1.2fr] gap-6">
          <Reveal className="glass h-fit self-start rounded-3xl p-6 md:p-8">
            <h3 className="font-display text-2xl font-semibold">Reach out</h3>
            <p className="mt-2 text-base text-muted-foreground">
              Whether it's a collaboration, a hackathon, or just a chat about AI — my inbox is open.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {profile?.email_public && (
                <li className="flex items-center gap-3">
                  <span className="grid place-items-center h-9 w-9 rounded-xl glass">
                    <Mail className="size-4 text-primary" />
                  </span>
                  {(() => {
                    const mailto = toMailto(profile.email_public);
                    return mailto ? (
                      <a href={mailto} className="hover:text-primary">
                        {profile.email_public}
                      </a>
                    ) : (
                      <span>{profile.email_public}</span>
                    );
                  })()}
                </li>
              )}
              {profile?.location && (
                <li className="flex items-center gap-3">
                  <span className="grid place-items-center h-9 w-9 rounded-xl glass">
                    <MapPin className="size-4 text-primary" />
                  </span>
                  <span>{profile.location}</span>
                </li>
              )}
            </ul>
            <div className="mt-6 flex gap-2">
              {displayedSocials.map((s) => {
                const Icon = iconMap[s.icon] ?? Mail;
                const link = toLinkProps(s.url, s.icon);
                if (!link) return null;
                return (
                  <a
                    key={s.id}
                    {...anchorAttrs(link)}
                    aria-label={s.platform}
                    className="grid place-items-center h-10 w-10 rounded-xl glass hover:text-primary hover:scale-105 transition-[transform,color] duration-200 ease-out"
                  >
                    <Icon className="size-4" />
                  </a>
                );
              })}
            </div>
          </Reveal>

          <Reveal delay={staggerDelay(1)}>
            <form onSubmit={onSubmit} className="glass rounded-3xl p-6 md:p-8 grid gap-4">
              <input
                type="text"
                name="hp"
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Field name="name" label="Name" />
                <Field name="email" label="Email" type="email" />
              </div>
              <Field name="subject" label="Subject" />
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Message
                </label>
                <textarea
                  name="message"
                  required
                  rows={5}
                  className="mt-1 w-full rounded-xl bg-transparent border border-glass-border px-4 py-3 outline-none focus:ring-2 ring-primary/40 resize-none"
                />
              </div>
              <button
                disabled={submitting}
                className="mt-2 inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-primary text-primary-foreground font-medium shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
                Send message
              </button>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Field({ name, label, type = "text" }: { name: string; label: string; type?: string }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-muted-foreground">{label}</label>
      <input
        name={name}
        type={type}
        required={name !== "subject"}
        className="mt-1 w-full h-11 rounded-xl bg-transparent border border-glass-border px-4 outline-none focus:ring-2 ring-primary/40"
      />
    </div>
  );
}