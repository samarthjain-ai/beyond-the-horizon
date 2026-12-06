import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Environment } from "@/lib/forest-scenes";

/**
 * The site uses one persistent day/night environment toggle.
 *
 * `theme` is kept (always "dark") plus `toggle`/`setTheme`, so existing callers
 * (Toaster, SecretModes, etc.) keep compiling.
 */
type Theme = "dark";
type Ctx = {
  theme: Theme;
  toggle: () => void;
  setTheme: (t: Theme) => void;
  environment: Environment;
  setEnvironment: (e: Environment) => void;
  toggleEnvironment: () => void;
};

const ThemeContext = createContext<Ctx | null>(null);
const STORAGE_KEY = "forest:environment";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [environment, setEnvironment] = useState<Environment>("night");

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "night" || stored === "day") setEnvironment(stored);
    else if (stored === "evening") setEnvironment("day");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("dark");
    root.classList.remove("light"); // legacy paper theme is retired
    root.dataset.env = environment;
    localStorage.setItem(STORAGE_KEY, environment);
  }, [environment]);

  const toggleEnvironment = () => setEnvironment((e) => (e === "night" ? "day" : "night"));

  return (
    <ThemeContext.Provider
      value={{
        theme: "dark",
        toggle: toggleEnvironment,
        setTheme: () => {},
        environment,
        setEnvironment,
        toggleEnvironment,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}