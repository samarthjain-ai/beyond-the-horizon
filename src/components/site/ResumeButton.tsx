import { useQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import {
  profileQuery,
  educationQuery,
  experiencesQuery,
  projectsQuery,
  certificationsQuery,
  techStackQuery,
} from "@/lib/queries";
import { downloadResume } from "@/lib/resume";

/** Downloads the live-generated resume, or the uploaded PDF override. */
export function ResumeButton({
  className = "",
  label = "Resume",
}: {
  className?: string;
  label?: string;
}) {
  const { data: profile, isLoading: profileLoading } = useQuery(profileQuery);
  const { data: education = [], isLoading: educationLoading } = useQuery(educationQuery);
  const { data: experiences = [], isLoading: experiencesLoading } = useQuery(experiencesQuery);
  const { data: projects = [], isLoading: projectsLoading } = useQuery(projectsQuery);
  const { data: certifications = [], isLoading: certificationsLoading } =
    useQuery(certificationsQuery);
  const { data: tech = [], isLoading: techLoading } = useQuery(techStackQuery);

  const p = profile as Record<string, unknown> | null | undefined;
  const useUpload =
    p?.resume_mode === "upload" && typeof p?.resume_url === "string" && p.resume_url;
  const loading =
    profileLoading ||
    educationLoading ||
    experiencesLoading ||
    projectsLoading ||
    certificationsLoading ||
    techLoading;

  if (useUpload) {
    const resumeUrl = normalizeResumeUrl(String(p!.resume_url));
    return (
      <a href={resumeUrl} target="_blank" rel="noreferrer" download className={className}>
        <Download className="size-4" /> {label}
      </a>
    );
  }

  function normalizeResumeUrl(value: string) {
    const driveMatch = value.match(/drive\.google\.com\/file\/d\/([^/]+)/);
    return driveMatch ? `https://drive.google.com/uc?export=download&id=${driveMatch[1]}` : value;
  }

  return (
    <button
      type="button"
      disabled={loading}
      aria-busy={loading}
      onClick={() =>
        downloadResume({
          profile: p ?? null,
          education: education as Record<string, unknown>[],
          experiences: experiences as Record<string, unknown>[],
          projects: (projects as Record<string, unknown>[]).filter((x) => x.published !== false),
          certifications: (certifications as Record<string, unknown>[]).filter(
            (x) => x.published !== false,
          ),
          tech: tech as Record<string, unknown>[],
        })
      }
      // B6: simple 50% opacity + wait cursor while loading — removes the confusing
      //     permanently-disabled visual that the tinted color override created.
      className={`${className} disabled:pointer-events-none disabled:cursor-wait disabled:opacity-50`}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}{" "}
      {loading ? "Preparing…" : label}
    </button>
  );
}
