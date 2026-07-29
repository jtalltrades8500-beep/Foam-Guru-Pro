import { useState, useRef, useEffect, useCallback } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useStore } from "@/lib/store";
import { runTool } from "@/lib/ai-tool-runner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "sonner";
import { Send, Shield, MessagesSquare, Wrench, CheckCircle2, XCircle, Loader2, X, Mic, Square } from "lucide-react";
import { cn } from "@/lib/utils";

const QUICK = [
  "What jobs are on the schedule this week?",
  "Schedule a closed-cell attic job for the Boudreaux residence next Tuesday at 8am",
  "Why is my foam tacky?",
];

export function FoamGuruBubble() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { state, set } = useStore();
  const [preparedJob, setPreparedJob] = useState<Record<string, unknown> | null>(null);

  const { messages, sendMessage, status, addToolResult } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    // Do NOT auto-send a follow-up completion after tools finish — the tool
    // result card is the confirmation. Saves a full LLM round-trip (~1s).
    onToolCall: async ({ toolCall }) => {
      if (toolCall.toolName === "prepare_job") {
        setPreparedJob((toolCall.input ?? {}) as Record<string, unknown>);
      }
      const result = await runTool(
        toolCall.toolName,
        (toolCall.input ?? {}) as Record<string, unknown>,
        state,
        set,
      );
      await addToolResult({
        tool: toolCall.toolName,
        toolCallId: toolCall.toolCallId,
        output: result,
      });
    },

  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status, open]);

  // Hide bubble on the dedicated AI page — it's redundant there.
  if (path.startsWith("/ai")) return null;

  const busy = status === "streaming" || status === "submitted";
  const logPreparedJob = async () => {
    if (!preparedJob) return;
    const result = await runTool("create_job", preparedJob, state, set);
    if (result.ok) {
      toast.success(result.message);
      setPreparedJob(null);
    } else {
      toast.error(result.needsClarification);
    }
  };

  const send = (text: string) => {
    if (!text.trim() || busy) return;
    if (preparedJob && /^(yes|yep|yeah|correct|confirm|log it|go ahead|do it|ready)[.!\s]*$/i.test(text.trim())) {
      logPreparedJob();
      setInput("");
      return;
    }
    sendMessage({ text });
    setInput("");
  };

  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const stopRecording = useCallback(() => {
    recorderRef.current?.stop();
    setRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4";
      const rec = new MediaRecorder(stream, { mimeType: mime });
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(chunksRef.current, { type: mime });
        if (blob.size < 1024) {
          toast.error("That recording was too short — try again.");
          return;
        }
        setTranscribing(true);
        try {
          const fd = new FormData();
          fd.append("file", blob, `recording.${mime === "audio/webm" ? "webm" : "mp4"}`);
          const res = await fetch("/api/transcribe", { method: "POST", body: fd });
          if (!res.ok) throw new Error(await res.text());
          const data = await res.json();
          const text = (data.text ?? "").trim();
          if (!text) {
            toast.error("Didn't catch that — try again.");
            return;
          }
          send(text);
        } catch (err) {
          console.error(err);
          toast.error("Transcription failed.");
        } finally {
          setTranscribing(false);
        }
      };
      rec.start();
      recorderRef.current = rec;
      setRecording(true);
    } catch (err) {
      console.error(err);
      toast.error("Microphone access denied.");
    }
  }, [send]);


  return (
    <>
      {/* Floating bubble */}
      <button
        onClick={() => setOpen(true)}
        aria-label="Open Foam Guru assistant"
        className={cn(
          "fixed z-50 grid place-items-center rounded-full shadow-glow gradient-primary text-primary-foreground",
          "h-14 w-14 transition-transform hover:scale-105 active:scale-95",
          // Sit above the mobile bottom nav (h≈56) and to the right
          "bottom-20 right-4 md:bottom-6 md:right-6",
        )}
      >
        <Shield className="h-6 w-6" strokeWidth={2.5} />
        <span className="absolute -top-1 -right-1 grid place-items-center h-5 w-5 rounded-full bg-safety text-black text-[10px] font-black border-2 border-background">
          AI
        </span>
      </button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="p-0 w-full sm:max-w-md flex flex-col gap-0"
        >
          <SheetHeader className="p-4 border-b border-border/60 flex-row items-center gap-2 space-y-0">
            <div className="grid place-items-center h-9 w-9 rounded-xl gradient-primary shrink-0">
              <Shield className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-sm font-bold leading-tight">Foam Guru</SheetTitle>
              <div className="text-[11px] text-muted-foreground">AI assistant · Live tools</div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close">
              <X className="h-4 w-4" />
            </Button>
          </SheetHeader>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-6">
                <div className="grid place-items-center h-12 w-12 mx-auto rounded-2xl gradient-primary shadow-glow">
                  <MessagesSquare className="h-5 w-5 text-primary-foreground" />
                </div>
                <div className="mt-3 font-bold text-sm">Just ask.</div>
                <div className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                  Schedule jobs, look up customers, or diagnose a spray issue — from anywhere in the app.
                </div>
              </div>
            )}
            {messages.map((m) => (
              <MessageBubble key={m.id} message={m} />
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground pl-2">
                <Loader2 className="h-3 w-3 animate-spin" /> Thinking…
              </div>
            )}
          </div>

          <div className="p-3 border-t border-border/60 space-y-2">
            {preparedJob && (
              <Button className="w-full gradient-primary text-primary-foreground font-bold" onClick={logPreparedJob}>
                <CheckCircle2 className="h-4 w-4" /> Log job now
              </Button>
            )}
            <div className="flex flex-wrap gap-1.5">
              {QUICK.map((p) => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  disabled={busy}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-border/60 hover:bg-accent/50 transition-colors disabled:opacity-40 text-left"
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={recording ? "Listening…" : transcribing ? "Transcribing…" : "Ask Foam Guru anything…"}
                disabled={recording || transcribing}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <div className="flex flex-col gap-2">
                <Button
                  variant={recording ? "destructive" : "outline"}
                  size="icon"
                  onClick={recording ? stopRecording : startRecording}
                  disabled={busy || transcribing}
                  aria-label={recording ? "Stop recording" : "Record voice message"}
                  className={cn(recording && "animate-pulse")}
                >
                  {transcribing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : recording ? (
                    <Square className="h-4 w-4 fill-current" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  className="gradient-primary text-primary-foreground font-bold"
                  size="icon"
                  onClick={() => send(input)}
                  disabled={busy || recording || transcribing}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function MessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div className="max-w-[88%] space-y-2">
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <div
                key={i}
                className={cn(
                  "rounded-2xl px-3.5 py-2 text-sm whitespace-pre-wrap",
                  isUser
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-surface-2 border border-border/50",
                )}
              >
                {part.text}
              </div>
            );
          }
          if (part.type?.startsWith("tool-")) {
            const toolName = part.type.slice("tool-".length);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const p = part as any;
            const s = p.state as string;
            const running = s === "input-streaming" || s === "input-available";
            const done = s === "output-available";
            const errored = s === "output-error";
            const output = p.output as { ok?: boolean; message?: string; needsClarification?: string } | undefined;
            return (
              <div key={i} className="rounded-xl border border-border/60 bg-surface-2 text-xs overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2 bg-surface-1/50">
                  {running && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                  {done && output?.ok && <CheckCircle2 className="h-3.5 w-3.5 text-safety" />}
                  {(errored || output?.ok === false) && <XCircle className="h-3.5 w-3.5 text-destructive" />}
                  {!running && !done && !errored && <Wrench className="h-3.5 w-3.5 text-muted-foreground" />}
                  <span className="font-bold uppercase tracking-wide text-[10px]">{toolName.replace(/_/g, " ")}</span>
                </div>
                {done && output && (
                  <div className="px-3 py-2 text-muted-foreground">
                    {output.message ?? output.needsClarification}
                  </div>
                )}
                {running && <div className="px-3 py-2 text-muted-foreground">Running…</div>}
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
