import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { GraduationCap, Plus, Trash2, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useIsOwner } from "@/components/owner-only";
import { extractYouTubeId, seedAcademy, type TrainingModule } from "@/lib/academy";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApprenticeshipPanel } from "@/components/apprenticeship-panel";
import { LessonLibrary } from "@/components/lesson-library";

export const Route = createFileRoute("/training")({
  head: () => ({
    meta: [
      { title: "Academy Training — Foam Guru" },
      { name: "description", content: "Spray foam academy: PPE, equipment setup, spray technique, troubleshooting and code best practices for the crew." },
      { property: "og:title", content: "Academy Training — Foam Guru" },
      { property: "og:description", content: "Crew training modules for spray foam safety, technique and troubleshooting." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TrainingPage,
});

function TrainingPage() {
  const { state, set } = useStore();
  const isOwner = useIsOwner();
  const modules = [...(state.training ?? [])].sort((a, b) => a.orderIndex - b.orderIndex);
  const progress = state.trainingProgress ?? {};
  const [expanded, setExpanded] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", content: "", videoUrl: "" });

  const completedCount = modules.filter((m) => progress[m.id]).length;
  const pct = modules.length ? Math.round((completedCount / modules.length) * 100) : 0;

  const toggleComplete = (id: string) =>
    set((s) => ({ ...s, trainingProgress: { ...(s.trainingProgress ?? {}), [id]: !s.trainingProgress?.[id] } }));

  const addModule = () => {
    if (!form.title.trim()) return;
    const mod: TrainingModule = {
      id: `train-${Date.now()}`,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      content: form.content.trim() || undefined,
      videoUrl: form.videoUrl.trim() || undefined,
      orderIndex: modules.length,
    };
    set((s) => ({ ...s, training: [...(s.training ?? []), mod] }));
    setForm({ title: "", description: "", content: "", videoUrl: "" });
    setOpen(false);
    toast.success("Training module added");
  };

  const deleteModule = (id: string) => {
    set((s) => ({ ...s, training: (s.training ?? []).filter((m) => m.id !== id) }));
    toast.success("Module deleted");
  };

  const restoreAcademy = () => {
    set((s) => {
      const existing = s.training ?? [];
      const titles = new Set(existing.map((m) => m.title));
      const missing = seedAcademy().filter((m) => !titles.has(m.title));
      return { ...s, training: [...missing, ...existing].map((m, i) => ({ ...m, orderIndex: i })) };
    });
    toast.success("Academy library restored");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Academy"
        subtitle="Crew training — safety, technique, troubleshooting"
      />

      <Tabs defaultValue="library">
        <TabsList className="w-full">
          <TabsTrigger value="library" className="flex-1">Library</TabsTrigger>
          <TabsTrigger value="modules" className="flex-1">Modules</TabsTrigger>
          <TabsTrigger value="apprentice" className="flex-1">Apprentice</TabsTrigger>
        </TabsList>

        <TabsContent value="library" className="mt-4">
          <LessonLibrary />
        </TabsContent>

        <TabsContent value="apprentice" className="mt-4">
          <ApprenticeshipPanel />
        </TabsContent>


        <TabsContent value="modules" className="mt-4 space-y-4">
      <Card className="p-4 border-border/50">
        <div className="flex items-center justify-between gap-3 mb-2">
          <div>
            <p className="text-sm font-semibold">Your progress</p>
            <p className="text-xs text-muted-foreground">
              {completedCount} of {modules.length} modules completed
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isOwner && (
              <Button size="sm" variant="outline" onClick={restoreAcademy}>
                <RotateCcw className="h-4 w-4 mr-1" /> Restore
              </Button>
            )}
            {isOwner && (
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <Button size="sm">
                    <Plus className="h-4 w-4 mr-1" /> Module
                  </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>New training module</SheetTitle>
                  </SheetHeader>
                  <div className="space-y-3 pt-4">
                    <div>
                      <Label>Title</Label>
                      <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Rig Safety Walkthrough" />
                    </div>
                    <div>
                      <Label>Description</Label>
                      <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Brief overview" />
                    </div>
                    <div>
                      <Label>Video URL (YouTube)</Label>
                      <Input value={form.videoUrl} onChange={(e) => setForm((f) => ({ ...f, videoUrl: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
                    </div>
                    <div>
                      <Label>Content (Markdown supported)</Label>
                      <Textarea rows={7} value={form.content} onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))} placeholder="Full training material…" />
                    </div>
                    <Button className="w-full" disabled={!form.title.trim()} onClick={addModule}>
                      Save module
                    </Button>
                  </div>
                </SheetContent>
              </Sheet>
            )}
          </div>
        </div>
        <Progress value={pct} className="h-2" />
      </Card>

      {modules.length === 0 ? (
        <Card className="p-10 text-center border-border/50">
          <GraduationCap className="h-10 w-10 mx-auto text-muted-foreground/50 mb-2" />
          <p className="text-sm text-muted-foreground">No training modules yet.</p>
          {isOwner && (
            <Button variant="outline" size="sm" className="mt-3" onClick={restoreAcademy}>
              Load academy library
            </Button>
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {modules.map((mod) => {
            const done = !!progress[mod.id];
            const isOpen = expanded === mod.id;
            return (
              <Card key={mod.id} className={done ? "border-primary/40 bg-primary/5" : "border-border/50"}>
                <div className="p-4 flex items-start gap-3">
                  <Checkbox checked={done} onCheckedChange={() => toggleComplete(mod.id)} className="mt-0.5" />
                  <button
                    className="flex-1 min-w-0 text-left"
                    onClick={() => setExpanded(isOpen ? null : mod.id)}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-semibold ${done ? "line-through text-muted-foreground" : ""}`}>
                        {mod.title}
                      </span>
                      {mod.videoUrl && <Play className="h-3.5 w-3.5 text-primary shrink-0" />}
                    </div>
                    {mod.description && (
                      <p className="text-xs text-muted-foreground mt-0.5">{mod.description}</p>
                    )}
                  </button>
                  {isOwner && (
                    <button
                      onClick={() => deleteModule(mod.id)}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                      aria-label={`Delete ${mod.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                {isOpen && (
                  <div className="px-4 pb-4 pl-11 space-y-3">
                    {mod.videoUrl &&
                      (() => {
                        const ytId = extractYouTubeId(mod.videoUrl);
                        return ytId ? (
                          <div className="aspect-video rounded-lg overflow-hidden bg-black">
                            <iframe
                              src={`https://www.youtube.com/embed/${ytId}`}
                              className="h-full w-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              title={mod.title}
                            />
                          </div>
                        ) : (
                          <a href={mod.videoUrl} target="_blank" rel="noreferrer noopener" className="text-sm text-primary underline flex items-center gap-1">
                            <Play className="h-4 w-4" /> Watch video
                          </a>
                        );
                      })()}
                    {mod.content && (
                      <div className="text-sm space-y-2 [&_h2]:text-xs [&_h2]:font-bold [&_h2]:uppercase [&_h2]:tracking-wide [&_h2]:text-primary [&_h2]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_strong]:text-foreground [&_table]:w-full [&_table]:text-xs [&_th]:text-left [&_th]:border-b [&_th]:border-border [&_th]:py-1 [&_td]:border-b [&_td]:border-border/50 [&_td]:py-1 [&_td]:text-muted-foreground">
                        <ReactMarkdown>{mod.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
