import { useCallback, useRef } from "react";

export function useChapterNavigationController(onNavigate?: () => void, duration = 680) {
  const locked = useRef(false);

  return useCallback(() => {
    if (locked.current) return;
    locked.current = true;
    onNavigate?.();
    window.setTimeout(() => {
      locked.current = false;
    }, duration);
  }, [duration, onNavigate]);
}
