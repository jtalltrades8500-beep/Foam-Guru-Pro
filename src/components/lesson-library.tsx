import { useMemo, useState } from "react";
import { BookOpen, Loader2, Pause, Play, Search, Square, Volume2, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useNarration } from "@/hooks/use-narration";
import { LESSONS, LESSON_CATEGORIES, lessonNarration, type Lesson, type LessonCategory } from "@/lib/lessons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function LessonLibrary() {
  const { state, set } = useStore();
  const progress = state.trainingProgress ?? {};
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<LessonCategory | "All">("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [rate, setRateValue] = useState(1);
  const { state: speech, play, stop, pauseResume, setRate } = useNarration();

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return LESSONS.filter(
      (l) =>
        (cat === "All" || l.category === cat) &&
        (!needle ||
          l.title.toLowerCase().includes(needle) ||
          l.category.toLowerCase().includes(needle) ||
          l.script.toLowerCase().includes(needle)),
    );
  }, [q, cat]);

  const doneCount = LESSONS.filter((l) => progress[l.id]).length;
  const pct = Math.round((doneCount / LESSONS.length) * 100);

  const toggleDone = (id: string) =>
    set((s) => ({ ...s, trainingProgress: { ...(s.trainingProgress ?? {}), [id]: !s.trainingProgress?.[id] } }));

  const speakLesson = (l: Lesson) => {
    void play(l.id, lessonNarration(l));
  };

  const changeRate = (v: string) => {
    const r = Number(v);
    setRateValue(r);
    setRate(r);
  };


  return (
    <div className="space-y-4">
      <Card className="p-4 border-border/50 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Training library</p>
            <p className="text-xs text-muted-foreground">
              {doneCount} of {LESSONS.length} lessons complete
            </p>
          </div>
          <Badge variant="secondary" className="shrink-0">
            <Volume2 className="h-3 w-3 mr-1" /> Narrated
          </Badge>

        </div>
        <Progress value={pct} className="h-2" />
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search 60 lessons…"
              className="pl-9"
            />
          </div>
          <div className="flex gap-2">
            <Select value={cat} onValueChange={(v) => setCat(v as LessonCategory | "All")}>
              <SelectTrigger className="flex-1 sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All categories</SelectItem>
                {LESSON_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(rate)} onValueChange={changeRate}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[0.8, 1, 1.15, 1.3, 1.5].map((r) => (
                  <SelectItem key={r} value={String(r)}>
                    {r}×
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Every lesson is narrated by the same Foam Guru instructor voice on every device.
        </p>
        {speech.error && <p className="text-xs text-destructive">Narration failed: {speech.error}</p>}
      </Card>

      {speech.id && (
        <Card className="p-3 border-primary/40 bg-primary/5 sticky top-2 z-20">
          <div className="flex items-center gap-3">
            {speech.loading ? (
              <Loader2 className="h-4 w-4 text-primary shrink-0 animate-spin" />
            ) : (
              <Volume2 className="h-4 w-4 text-primary shrink-0 animate-pulse" />
            )}
            <p className="flex-1 min-w-0 truncate text-xs font-medium">
              {speech.loading ? "Loading narration…" : LESSONS.find((l) => l.id === speech.id)?.title}
            </p>
            <Button size="sm" variant="outline" onClick={pauseResume} disabled={speech.loading}>
              {speech.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </Button>
            <Button size="sm" variant="outline" onClick={stop}>
              <Square className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}


      {filtered.length === 0 ? (
        <Card className="p-10 text-center border-border/50">
          <BookOpen className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
          <p className="text-sm text-muted-foreground">No lessons match that search.</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((l) => {
            const done = !!progress[l.id];
            const isOpen = expanded === l.id;
            const playing = speech.id === l.id;
            return (
              <Card key={l.id} className={done ? "border-primary/40 bg-primary/5" : "border-border/50"}>
                <div className="p-4 flex items-start gap-3">
                  <Checkbox checked={done} onCheckedChange={() => toggleDone(l.id)} className="mt-1" />
                  <button className="flex-1 min-w-0 text-left" onClick={() => setExpanded(isOpen ? null : l.id)}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono text-muted-foreground">
                        {String(l.num).padStart(2, "0")}
                      </span>
                      <span className={`text-sm font-semibold ${done ? "line-through text-muted-foreground" : ""}`}>
                        {l.title}
                      </span>
                      {done && <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[10px]">
                        {l.category}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">{l.minutes} min</span>
                    </div>
                  </button>
                  <Button
                    size="sm"
                    variant={playing ? "default" : "outline"}
                    className="shrink-0"
                    onClick={() => (playing ? stop() : speakLesson(l))}
                    aria-label={playing ? `Stop ${l.title}` : `Play ${l.title}`}
                  >
                    {playing && speech.loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : playing ? (
                      <Square className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>

                </div>
                {isOpen && (
                  <div className="px-4 pb-4 pl-11 space-y-3">
                    <p className="text-sm text-muted-foreground leading-relaxed">{l.script}</p>
                    <div className="rounded-lg border border-border/60 bg-muted/30 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-primary mb-1.5">
                        Key takeaways
                      </p>
                      <ul className="list-disc pl-4 space-y-1">
                        {l.keyPoints.map((k) => (
                          <li key={k} className="text-xs text-muted-foreground">
                            {k}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
