import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { enableSoundByDefault, getAudioState, useAudioSettings } from "@/lib/audio-settings";
import { attachHoverSounds } from "@/lib/hover-sound";
import { setAmbienceVisible } from "@/lib/ambience";
import { getAudioContext, playHoverChime, resumeAudioContext } from "@/lib/ui-sound";

/**
 * Small, non-blocking hint shown only while the browser is still holding the sound back
 * (browsers need one click, tap or key press first). It never intercepts clicks, disappears as
 * soon as the sound is running, and gives up on its own after 20 seconds.
 */
function SoundHint() {
  const { master } = useAudioSettings();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!master) {
      setBlocked(false);
      return;
    }
    const ctx = getAudioContext();
    if (!ctx) return;
    let gaveUp = false;
    const sync = () => setBlocked(!gaveUp && ctx.state !== "running");
    const first = window.setTimeout(sync, 700); // give autoplay a moment to succeed
    const giveUp = window.setTimeout(() => {
      gaveUp = true;
      setBlocked(false);
    }, 20000);
    ctx.addEventListener("statechange", sync);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(giveUp);
      ctx.removeEventListener("statechange", sync);
    };
  }, [master]);

  if (!master || !blocked) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="glass pointer-events-none fixed bottom-5 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs text-foreground"
    >
      <Volume2 className="size-3.5 shrink-0 text-primary" aria-hidden />
      <span>Click anywhere for sound</span>
    </div>
  );
}

/**
 * Wires the sound system to the page. Its only visible part is the small SoundHint above.
 *
 *  - the crystal hover chime (see lib/hover-sound.ts for exactly when it plays);
 *  - the ambience steps aside while the tab is hidden and returns when it is visible again;
 *  - after a phone interrupts audio (a call, switching apps), the next tap wakes it again.
 *
 * Sound is on by default: it starts at load and, if the browser holds audio back, at the visitor's
 * first click, tap or key press. It stays off if they switched it off themselves before.
 */
export function AudioDirector() {
  useEffect(() => {
    const detachHover = attachHoverSounds({
      canPlay: () => {
        const audio = getAudioState();
        return audio.master && audio.hover && audio.hoverVolume > 0.01;
      },
      play: () => playHoverChime(getAudioState().hoverVolume),
    });

    const detachAutoSound = enableSoundByDefault();

    const onVisibility = () => {
      if (getAudioState().master) setAmbienceVisible(!document.hidden);
    };
    const onGesture = () => {
      if (getAudioState().master) resumeAudioContext();
    };

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("pointerdown", onGesture, { passive: true });
    return () => {
      detachHover();
      detachAutoSound();
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("pointerdown", onGesture);
    };
  }, []);

  return <SoundHint />;
}