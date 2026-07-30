import { useCallback, useEffect, useRef, useState } from "react";

/** Split narration into chunks that stay well under the TTS input limit. */
function chunkForTTS(text: string, maxWords = 300): string[] {
  const wordCount = (s: string) => (s.match(/\S+/g) ?? []).length;
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };
  for (const sentence of sentences) {
    if (wordCount(sentence) > maxWords) {
      flush();
      const words = sentence.match(/\S+/g) ?? [];
      for (let i = 0; i < words.length; i += maxWords) {
        chunks.push(words.slice(i, i + maxWords).join(" "));
      }
      continue;
    }
    if (current && wordCount(current) + wordCount(sentence) > maxWords) flush();
    current += sentence;
  }
  flush();
  return chunks;
}

async function fetchChunk(text: string, signal: AbortSignal): Promise<string> {
  const res = await fetch("/api/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
    signal,
  });
  if (!res.ok) throw new Error(`TTS failed: ${res.status}`);
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

export type NarrationState = {
  id: string | null;
  paused: boolean;
  loading: boolean;
  error: string | null;
};

/**
 * Read-aloud powered by one fixed AI narrator voice, so every lesson sounds
 * identical on every device and browser.
 */
export function useNarration() {
  const [state, setState] = useState<NarrationState>({
    id: null,
    paused: false,
    loading: false,
    error: null,
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const urlsRef = useRef<string[]>([]);
  const rateRef = useRef(1);

  const cleanup = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const stop = useCallback(() => {
    cleanup();
    setState({ id: null, paused: false, loading: false, error: null });
  }, [cleanup]);

  const play = useCallback(
    async (id: string, text: string) => {
      cleanup();
      const controller = new AbortController();
      abortRef.current = controller;
      setState({ id, paused: false, loading: true, error: null });

      const chunks = chunkForTTS(text);
      try {
        let nextUrl = await fetchChunk(chunks[0], controller.signal);
        if (controller.signal.aborted) return;
        setState((s) => (s.id === id ? { ...s, loading: false } : s));

        for (let i = 0; i < chunks.length; i++) {
          const url = nextUrl;
          urlsRef.current.push(url);
          const audio = new Audio(url);
          audio.playbackRate = rateRef.current;
          audioRef.current = audio;

          // Prefetch the next chunk while this one plays.
          const prefetch =
            i + 1 < chunks.length
              ? fetchChunk(chunks[i + 1], controller.signal).catch(() => null)
              : Promise.resolve(null);

          await new Promise<void>((resolve, reject) => {
            audio.onended = () => resolve();
            audio.onerror = () => reject(new Error("Playback failed"));
            audio.play().catch(reject);
          });
          if (controller.signal.aborted) return;

          const upcoming = await prefetch;
          if (controller.signal.aborted) return;
          if (!upcoming) break;
          nextUrl = upcoming;
        }
        setState({ id: null, paused: false, loading: false, error: null });
      } catch (err) {
        if (controller.signal.aborted) return;
        cleanup();
        setState({
          id: null,
          paused: false,
          loading: false,
          error: err instanceof Error ? err.message : "Narration failed",
        });
      }
    },
    [cleanup],
  );

  const pauseResume = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      void audio.play();
      setState((s) => ({ ...s, paused: false }));
    } else {
      audio.pause();
      setState((s) => ({ ...s, paused: true }));
    }
  }, []);

  const setRate = useCallback((r: number) => {
    rateRef.current = r;
    if (audioRef.current) audioRef.current.playbackRate = r;
  }, []);

  return { state, play, stop, pauseResume, setRate };
}
