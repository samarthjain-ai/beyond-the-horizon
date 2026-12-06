import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { profileQuery, socialsQuery } from "@/lib/queries";
import { Github, Linkedin, Instagram, Mail, Link as LinkIcon } from "lucide-react";
import type { ComponentType } from "react";
import { anchorAttrs, toLinkProps } from "@/lib/links";

const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  github: Github,
  linkedin: Linkedin,
  instagram: Instagram,
  mail: Mail,
  link: LinkIcon,
};

export function Footer() {
  const { data: profile } = useQuery(profileQuery);
  const { data: socials = [] } = useQuery(socialsQuery);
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

  return (
    <footer className="relative mt-20 border-t border-glass-border">
      <div className="container-wide py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <p className="font-display font-semibold">
            Made with <span className="text-primary">♥</span> by Samarth Jain
          </p>
          <p className="text-sm text-muted-foreground">Building AI for Tomorrow.</p>
        </div>
        <div className="flex items-center gap-2">
          {displayedSocials.map((s) => {
            const Icon = iconMap[s.icon] ?? LinkIcon;
            const link = toLinkProps(s.url, s.icon);
            if (!link) return null;
            return (
              <a
                key={s.id}
                {...anchorAttrs(link)}
                aria-label={s.platform}
                className="grid place-items-center h-10 w-10 rounded-xl glass hover:text-primary hover:scale-105 transition-all"
              >
                <Icon className="size-4" />
              </a>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} Samarth Jain</p>
      </div>
    </footer>
  );
}