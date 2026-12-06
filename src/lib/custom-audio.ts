/**
 * Your own audio files (optional).
 *
 * Put the files in  public/assets/audio/  and the site plays them instead of the built-in sounds:
 *
 *   public/assets/audio/ambience.mp3   background loop (a 30–120 s loop is ideal)
 *   public/assets/audio/hover.mp3      the short hover sound (under about 1.5 s)
 *
 * Either file can be missing: the site then keeps using its built-in sound for that part.
 * Using another name or format (.ogg, .m4a, .wav)? Change the path below.
 * Set a path to null to always use the built-in sound.
 *
 * Files are fetched only after the visitor switches sound on, and only once.
 */

export const CUSTOM_AMBIENCE_URL: string | null = "/assets/audio/ambience.mp3";
export const CUSTOM_HOVER_URL: string | null = null;

const cache = new Map<string, Promise<AudioBuffer | null>>();

/** Fetch and decode a file. Resolves to null (never throws) if it is missing or unreadable. */
export function loadAudioBuffer(ctx: BaseAudioContext, url: string | null): Promise<AudioBuffer | null> {
  if (!url) return Promise.resolve(null);
  let pending = cache.get(url);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(url);
        if (!response.ok) return null;
        // Some dev servers answer a missing file with the home page (status 200).
        if ((response.headers.get("content-type") ?? "").includes("text/html")) return null;
        return await ctx.decodeAudioData(await response.arrayBuffer());
      } catch {
        return null;
      }
    })();
    cache.set(url, pending);
  }
  return pending;
}

/**
 * Makes any recording loop without a click or a gap: the last `fade` seconds are blended
 * into the first `fade` seconds (equal-power), and the loop wraps there. The result is
 * `fade` seconds shorter than the original.
 */
export function makeSeamlessLoop(ctx: BaseAudioContext, source: AudioBuffer, fadeSeconds = 3): AudioBuffer {
  const rate = source.sampleRate;
  const fade = Math.min(Math.floor(fadeSeconds * rate), Math.floor(source.length / 4));
  if (fade < 2) return source;
  const length = source.length - fade;
  const out = ctx.createBuffer(source.numberOfChannels, length, rate);
  for (let c = 0; c < source.numberOfChannels; c++) {
    const from = source.getChannelData(c);
    const to = out.getChannelData(c);
    for (let i = 0; i < length; i++) {
      if (i < fade) {
        const t = (i / fade) * (Math.PI / 2);
        to[i] = from[i] * Math.sin(t) + from[length + i] * Math.cos(t);
      } else {
        to[i] = from[i];
      }
    }
  }
  return out;
}