import { useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import {
  Award, Bot, CalendarDays, CheckCircle2, ChevronDown, Loader2, Send, Sparkles,
} from "lucide-react";
import { useStore, type Employee } from "@/lib/store";
import { useIsOwner } from "@/components/owner-only";
import {
  APPRENTICE_PROGRAM, EMPTY_APPRENTICE_RECORD, currentDayNumber, isDayComplete,
  isDayTasksComplete, programProgress, targetEndDate, type ApprenticeDay, type ApprenticeRecord,
} from "@/lib/apprentice";
import { askCoach, dailyBriefing, gradeAnswers } from "@/lib/apprentice-ai.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ApprenticeshipPanel() {
  const { state, set } = useStore();
  const isOwner = useIsOwner();

  const apprentices = useMemo(
    () => state.employees.filter((e) => e.role === "Apprentice" || state.apprenticeProgress?.[e.id]),
    [state.employees, state.apprenticeProgress],
  );

  const [selectedId, setSelectedId] = useState<string>(apprentices[0]?.id ?? "");
  const employee = apprentices.find((e) => e.id === selectedId) ?? apprentices[0];
  const rec: ApprenticeRecord = (employee && state.apprenticeProgress?.[employee.id]) || EMPTY_APPRENTICE_RECORD;

  const update = (fn: (r: ApprenticeRecord) => ApprenticeRecord) => {
    if (!employee) return;
    set((s) => ({
      ...s,
      apprenticeProgress: {
        ...(s.apprenticeProgress ?? {}),
        [employee.id]: fn(s.apprenticeProgress?.[employee.id] ?? EMPTY_APPRENTICE_RECORD),
      },
    }));
  };

  if (!apprentices.length) {
    return (
      <Card className="p-8 text-center border-border/50">
        <Award className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
        <p className="text-sm font-semibold">No apprentices yet</p>
        <p className="text-xs text-muted-foreground mt-1">
          Add an employee with the role <span className="text-foreground">Apprentice</span> on the Employees page to start
          the 2-week program.
        </p>
      </Card>
    );
  }

  const prog = programProgress(rec);
  const today = currentDayNumber(rec);
  const endDate = targetEndDate(rec.startDate);
  const graduated = !!rec.signedOffAt;

  const signOff = () => {
    if (prog.done < APPRENTICE_PROGRAM.length) {
      toast.error("All 10 days must be complete (tasks + AI check) before sign-off.");
      return;
    }
    update((r) => ({ ...r, signedOffBy: "Owner", signedOffAt: new Date().toISOString() }));
    if (employee) {
      set((s) => ({
        ...s,
        employees: s.employees.map((e) => (e.id === employee.id ? { ...e, role: "Helper" as Employee["role"] } : e)),
      }));
    }
    toast.success("Apprenticeship signed off — role updated to Helper");
  };

  return (
    <div className="space-y-3">
      <Card className="p-4 border-border/50 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={employee?.id} onValueChange={setSelectedId}>
            <SelectTrigger className="flex-1 min-w-[150px]"><SelectValue placeholder="Select apprentice" /></SelectTrigger>
            <SelectContent>
              {apprentices.map((e) => <SelectItem key={e.id} value={e.id}>{e.name || "Unnamed"}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input
            type="date"
            className="w-[150px]"
            value={rec.startDate ?? ""}
            onChange={(e) => update((r) => ({ ...r, startDate: e.target.value }))}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {rec.startDate ? (
              <>
                <CalendarDays className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
                Day {today} of 10 · finishes {endDate}
              </>
            ) : (
              "Set a start date to begin the 2-week program"
            )}
          </span>
          <span>{prog.done}/{prog.total} days complete</span>
        </div>
        <Progress value={prog.pct} className="h-2" />

        {graduated ? (
          <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 p-2 text-xs">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            Graduated {new Date(rec.signedOffAt!).toLocaleDateString()}
          </div>
        ) : isOwner ? (
          <Button size="sm" className="w-full" onClick={signOff} disabled={prog.done < APPRENTICE_PROGRAM.length}>
            <Award className="h-4 w-4 mr-1" /> Sign off &amp; graduate
          </Button>
        ) : null}
      </Card>

      {([1, 2] as const).map((week) => (
        <div key={week} className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground px-1">
            Week {week} — {week === 1 ? "Safety, equipment, shadowing" : "Technique, quality, sign-off"}
          </p>
          {APPRENTICE_PROGRAM.filter((d) => d.week === week).map((day) => (
            <DayCard key={day.id} day={day} rec={rec} update={update} isToday={today === day.day} />
          ))}
        </div>
      ))}
    </div>
  );
}

function DayCard({
  day, rec, update, isToday,
}: {
  day: ApprenticeDay;
  rec: ApprenticeRecord;
  update: (fn: (r: ApprenticeRecord) => ApprenticeRecord) => void;
  isToday: boolean;
}) {
  const { state } = useStore();
  const [open, setOpen] = useState(isToday);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [briefing, setBriefing] = useState<string | null>(null);
  const [busy, setBusy] = useState<"ask" | "brief" | "grade" | null>(null);
  const [quiz, setQuiz] = useState<Record<string, string>>({});
  const [showQuiz, setShowQuiz] = useState(false);

  const check = rec.aiChecks?.[day.id];
  const tasksDone = isDayTasksComplete(day, rec);
  const complete = isDayComplete(day, rec);

  const moduleContent = day.linkedModuleTitle
    ? state.training?.find((m) => m.title === day.linkedModuleTitle)?.content
    : undefined;

  const ctx = {
    day: day.day,
    title: day.title,
    summary: day.summary,
    objectives: day.objectives,
    tasks: day.tasks.map((t) => t.label),
    moduleContent,
  };

  const run = async <T,>(kind: "ask" | "brief" | "grade", fn: () => Promise<T>, done: (r: T) => void) => {
    setBusy(kind);
    try {
      done(await fn());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "AI coach unavailable — try again.");
    } finally {
      setBusy(null);
    }
  };

  const submitQuiz = () =>
    run(
      "grade",
      () => gradeAnswers({ data: { day: ctx, answers: day.questions.map((q) => ({ question: q, answer: quiz[q] ?? "" })) } }),
      (res) => {
        update((r) => ({
          ...r,
          aiChecks: {
            ...(r.aiChecks ?? {}),
            [day.id]: { passed: res.passed, score: res.score, notes: res.notes, ts: new Date().toISOString() },
          },
        }));
        toast[res.passed ? "success" : "error"](
          res.passed ? `Passed — ${res.score}%` : `Needs review — ${res.score}%`,
        );
      },
    );

  return (
    <Card className={complete ? "border-primary/40 bg-primary/5" : isToday ? "border-primary/30" : "border-border/50"}>
      <button className="w-full p-4 flex items-start gap-3 text-left" onClick={() => setOpen((o) => !o)}>
        <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${complete ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
          {complete ? <CheckCircle2 className="h-4 w-4" /> : day.day}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold">{day.title}</span>
            {isToday && !complete && <Badge className="h-4 px-1.5 text-[10px]">Today</Badge>}
            {check && (
              <Badge variant="outline" className={`h-4 px-1.5 text-[10px] ${check.passed ? "text-primary border-primary/40" : "text-destructive border-destructive/40"}`}>
                AI {check.score}%
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{day.summary}</p>
        </div>
        <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary mb-1">Objectives</p>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc pl-4">
              {day.objectives.map((o) => <li key={o}>{o}</li>)}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary mb-1">Hands-on tasks</p>
            <div className="space-y-2">
              {day.tasks.map((t) => (
                <label key={t.id} className="flex items-start gap-2 text-xs">
                  <Checkbox
                    checked={!!rec.tasks?.[t.id]}
                    onCheckedChange={() =>
                      update((r) => ({ ...r, tasks: { ...(r.tasks ?? {}), [t.id]: !r.tasks?.[t.id] } }))
                    }
                    className="mt-0.5"
                  />
                  <span className={rec.tasks?.[t.id] ? "line-through text-muted-foreground" : ""}>{t.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* AI briefing */}
          <div className="rounded-lg border border-border/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" /> AI coach
              </span>
              <Button size="sm" variant="outline" className="h-7 text-[11px]" disabled={busy !== null}
                onClick={() => run("brief", () => dailyBriefing({ data: { day: ctx } }), (r) => setBriefing(r.briefing))}>
                {busy === "brief" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Today's briefing"}
              </Button>
            </div>
            {briefing && (
              <div className="prose-training text-xs text-muted-foreground">
                <ReactMarkdown>{briefing}</ReactMarkdown>
              </div>
            )}
            <div className="flex gap-2">
              <Input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && question.trim() && !busy) {
                    run("ask", () => askCoach({ data: { question: question.trim(), day: ctx } }), (r) => { setAnswer(r.answer); setQuestion(""); });
                  }
                }}
                placeholder="Ask anything about today…"
                className="h-8 text-xs"
              />
              <Button size="sm" className="h-8 px-3" disabled={!question.trim() || busy !== null}
                onClick={() => run("ask", () => askCoach({ data: { question: question.trim(), day: ctx } }), (r) => { setAnswer(r.answer); setQuestion(""); })}>
                {busy === "ask" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              </Button>
            </div>
            {answer && (
              <div className="rounded-lg bg-muted/40 p-2.5 flex gap-2">
                <Bot className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="prose-training text-xs"><ReactMarkdown>{answer}</ReactMarkdown></div>
              </div>
            )}
          </div>

          {/* Comprehension check */}
          <div className="rounded-lg border border-border/60 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Comprehension check</span>
              <Button size="sm" variant={check?.passed ? "outline" : "default"} className="h-7 text-[11px]"
                onClick={() => setShowQuiz((s) => !s)}>
                {showQuiz ? "Hide" : check ? "Retake" : "Check my understanding"}
              </Button>
            </div>

            {check && (
              <div className={`rounded-lg p-2.5 text-xs ${check.passed ? "bg-primary/10 text-foreground" : "bg-destructive/10 text-foreground"}`}>
                <p className="font-semibold mb-0.5">{check.passed ? "Passed" : "Needs review"} · {check.score}%</p>
                <p className="text-muted-foreground">{check.notes}</p>
              </div>
            )}

            {showQuiz && (
              <div className="space-y-2.5 pt-1">
                {day.questions.map((q) => (
                  <div key={q}>
                    <Label className="text-[11px] leading-snug">{q}</Label>
                    <Textarea
                      rows={2}
                      className="text-xs mt-1"
                      value={quiz[q] ?? ""}
                      onChange={(e) => setQuiz((s) => ({ ...s, [q]: e.target.value }))}
                      placeholder="Answer in your own words…"
                    />
                  </div>
                ))}
                <Button size="sm" className="w-full h-8 text-xs" disabled={busy !== null} onClick={submitQuiz}>
                  {busy === "grade" ? <><Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> Grading…</> : "Submit to AI coach"}
                </Button>
              </div>
            )}

            {!tasksDone && <p className="text-[11px] text-muted-foreground">Finish the tasks above and pass this check to complete Day {day.day}.</p>}
          </div>
        </div>
      )}
    </Card>
  );
}
