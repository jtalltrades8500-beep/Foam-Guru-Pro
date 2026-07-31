import { createFileRoute } from "@tanstack/react-router";

/** Fixed narrator voice so every lesson sounds the same on every device. */
const NARRATOR_VOICE = "alloy";

export const Route = createFileRoute("/api/speak")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        let body: { text?: string; speed?: number };
        try {
          body = await request.json();
        } catch {
          return new Response("Invalid JSON body", { status: 400 });
        }

        const text = (body.text ?? "").trim();
        if (!text) return new Response("text required", { status: 400 });

        const speed = Math.min(4, Math.max(0.25, Number(body.speed) || 1));

        const res = await fetch("https://ai.gateway.lovable.dev/v1/audio/speech", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "openai/gpt-4o-mini-tts",
            input: text,
            voice: NARRATOR_VOICE,
            speed,
            response_format: "mp3",
            instructions:
              "You are a calm, clear spray foam insulation trainer. Speak steadily and plainly, like a seasoned crew lead teaching a new hire.",
          }),
        });

        if (!res.ok) {
          const detail = await res.text().catch(() => "");
          return new Response(detail || `TTS failed: ${res.status}`, { status: res.status });
        }

        return new Response(res.body, {
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
