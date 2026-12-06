export type Environment = "night" | "day";

export const ENVIRONMENTS: Record<Environment, { label: string }> = {
  night: { label: "Night" },
  day: { label: "Day" },
};

export const backgroundImages: Record<Environment, string> = {
  day: "/images/forest/projects-evening.webp",
  night: "/images/forest/projects-night.webp",
};
