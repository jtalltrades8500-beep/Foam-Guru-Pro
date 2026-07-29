import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useStore } from "@/lib/store";
import { runTool } from "@/lib/ai-tool-runner";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Send, Shield, MessagesSquare, AlertTriangle, Wrench, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/ai")({
  head: () => ({ meta: [{ title: "Foam Guru AI — Your operations assistant" }] }),
  component: AiPage,
});

const SUGGESTED = [
  "Schedule a closed-cell attic job for the Boudreaux residence next Tuesday at 8am",
  "What jobs are on the schedule this week?",
  "Reschedule JOB-1042 to Friday morning",
  "Why is my foam tacky?",
];

function AiPage() {
  const { state, set } = useStore();
  const [input, setInput] = useState("");
  const [preparedJob, setPreparedJob] = useState<Record<string, unknown> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, addToolResult } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    // Skip the auto follow-up completion; the tool result card already confirms.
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
  }, [messages, status]);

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
    if (!text.trim() || status === "streaming" || status === "submitted") return;
    if (preparedJob && /^(yes|yep|yeah|correct|confirm|log it|go ahead|do it|ready)[.!\s]*$/i.test(text.trim())) {
      logPreparedJob();
      setInput("");
      return;
    }
    sendMessage({ text });
    setInput("");
  };

  const liveJob = state.jobs.find((j) => j.status === "in_progress");
  const busy = status === "streaming" || status === "submitted";

  return (
    <div className="space-y-5">
      <PageHeader title="Foam Guru AI" subtitle="Ask me to schedule jobs, update the board, or diagnose spray issues." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-border/50 flex flex-col h-[72vh]">
          <div className="p-4 border-b border-border/60 flex items-center gap-2">
            <div className="grid place-items-center h-9 w-9 rounded-xl gradient-primary">
              <Shield className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <div>
              <div className="font-bold">Foam Guru</div>
              <div className="text-[11px] text-muted-foreground">AI assistant · Live tools</div>
            </div>
            <Badge variant="outline" className="ml-auto text-[10px] bg-caution/10 text-caution border-caution/30">
              <AlertTriangle className="h-3 w-3" /> TDS overrides
            </Badge>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 && (
              <div className="text-center py-6">
                <div className="grid place-items-center h-14 w-14 mx-auto rounded-2xl gradient-primary shadow-glow">
                  <MessagesSquare className="h-6 w-6 text-primary-foreground" />
                </div>
                <div className="mt-3 font-bold">Just ask.</div>
                <div className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                  I can create jobs, reschedule, look up customers and crew, or answer diagnostic questions.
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
              {SUGGESTED.map((p) => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  disabled={busy}
                  className="text-[11px] px-2.5 py-1 rounded-full border border-border/60 hover:bg-accent/50 transition-colors disabled:opacity-40"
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
                placeholder="Schedule a job, reschedule, look up a customer, or ask a diagnostic question..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <Button
                className="gradient-primary text-primary-foreground font-bold"
                onClick={() => send(input)}
                disabled={busy}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4 border-border/50">
            <h3 className="font-bold text-sm mb-2">What I can do</h3>
            <ul className="text-xs space-y-1.5 text-muted-foreground">
              <li>• Create new jobs on the schedule</li>
              <li>• Reschedule or reassign existing jobs</li>
              <li>• Look up customers and crew</li>
              <li>• List upcoming work</li>
              <li>• Diagnose spray foam problems</li>
            </ul>
          </Card>
          <Card className="p-4 border-border/50">
            <h3 className="font-bold text-sm mb-2">Job context</h3>
            {liveJob ? (
              <div className="text-xs space-y-1">
                <div className="flex justify-between"><span className="text-muted-foreground">Live job</span><span className="font-semibold">{liveJob.code}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Scope</span><span className="text-right">{liveJob.scope}</span></div>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">No live session.</div>
            )}
            <div className="mt-3 pt-3 border-t border-border/50 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Jobs on board</span><span className="font-semibold">{state.jobs.length}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Customers</span><span className="font-semibold">{state.customers.length}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Crew</span><span className="font-semibold">{state.crew.length}</span></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: UIMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[85%] space-y-2")}>
        {message.parts.map((part, i) => {
          if (part.type === "text") {
            return (
              <div
                key={i}
                className={cn(
                  "rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap",
                  isUser ? "bg-primary text-primary-foreground font-semibold" : "bg-surface-2 border border-border/50",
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
            const state = p.state as string;
            const running = state === "input-streaming" || state === "input-available";
            const done = state === "output-available";
            const errored = state === "output-error";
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
                {running && (
                  <div className="px-3 py-2 text-muted-foreground">Running…</div>
                )}
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
