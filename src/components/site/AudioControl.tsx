import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Volume2, VolumeX } from "lucide-react";
import {
  setAmbience,
  setAmbienceVolume,
  setHover,
  setHoverVolume,
  setMaster,
  useAudioSettings,
} from "@/lib/audio-settings";

/**
 * The one audio control: a speaker button in the navbar that opens a small popover with
 * Sound (everything), Ambience + its volume, and Hover sounds + their volume.
 */
function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted disabled:opacity-50"
    >
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
      <span
        aria-hidden
        className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
          checked ? "border-primary bg-primary/70" : "border-glass-border bg-muted"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-foreground transition-[left] duration-200 motion-reduce:transition-none ${
            checked ? "left-[1.2rem]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

function Volume({
  id,
  label,
  value,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (next: number) => void;
  disabled?: boolean;
}) {
  const percent = Math.round(value * 100);
  return (
    <div className={`px-2 pb-2 ${disabled ? "opacity-50" : ""}`}>
      <label htmlFor={id} className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span>{percent}%</span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={percent}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        aria-valuetext={`${percent} percent`}
        className="mt-1 h-5 w-full cursor-pointer accent-[var(--primary)] disabled:cursor-not-allowed"
      />
    </div>
  );
}

export function AudioControl() {
  const audio = useAudioSettings();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panel.current?.contains(target) || trigger.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const label = audio.master ? "Audio settings, sound is on" : "Audio settings, sound is off";

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-haspopup="true"
        className="relative grid place-items-center h-9 w-9 border-2 border-pixel-line hover:text-primary transition-colors"
      >
        {audio.master ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panel}
            id={panelId}
            role="group"
            aria-label="Audio settings"
            className="glass-strong fixed right-4 top-[5.25rem] z-[60] w-[min(18rem,calc(100vw-2rem))] p-2 shadow-xl"
          >
            <Switch
              label="Sound"
              hint={audio.master ? "On" : "Off"}
              checked={audio.master}
              onChange={setMaster}
            />

            <div className="mx-2 my-1 border-t border-glass-border" />
            <Switch
              label="Ambience"
              hint="Quiet winter forest"
              checked={audio.ambience}
              onChange={setAmbience}
              disabled={!audio.master}
            />
            <Volume
              id={`${panelId}-ambience`}
              label="Ambience volume"
              value={audio.ambienceVolume}
              onChange={setAmbienceVolume}
              disabled={!audio.master || !audio.ambience}
            />

            <div className="mx-2 my-1 border-t border-glass-border" />
            <Switch
              label="Hover sounds"
              hint="A soft crystal chime"
              checked={audio.hover}
              onChange={setHover}
              disabled={!audio.master}
            />
            <Volume
              id={`${panelId}-hover`}
              label="Hover volume"
              value={audio.hoverVolume}
              onChange={setHoverVolume}
              disabled={!audio.master || !audio.hover}
            />
          </div>,
          document.body,
        )}
    </>
  );
}