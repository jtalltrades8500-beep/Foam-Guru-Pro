import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { evaluateReadiness, fmtNum, fmtPct } from "@/lib/calc";
import { toast } from "sonner";
import {
  Play, Pause, Square, Camera, StickyNote, AlertTriangle, RotateCw,
  Thermometer, Droplets, Gauge, Users, MapPin, WifiOff, Wifi, MessagesSquare,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/field")({
  head: () => ({ meta: [{ title: "Field Mode — Foam Guru" }, { name: "description", content: "One-handed field UI: readiness, live spray session, rotation timer, and material log." }] }),
  component: FieldMode,
});

function FieldMode() {
  const { state } = useStore();
  const [step, setStep] = useState<"today" | "readiness" | "session">("today");

  // pick today's first in-progress or scheduled job
  const job = state.jobs.find((j) => j.status === "in_progress") ?? state.jobs.find((j) => j.status === "scheduled");
  const customer = job ? state.customers.find((c) => c.id === job.customerId) : undefined;
  const product = job ? state.products.find((p) => p.id === job.productId) : undefined;

  const [online, setOnline] = useState(true);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Field Mode"
        subtitle={online ? "Online — changes sync live" : "Offline — 0 changes queued"}
        actions={
          <>
            <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border", online ? "text-ready border-ready/40 bg-ready/10" : "text-caution border-caution/40 bg-caution/10")}>
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {online ? "Online" : "Offline"}
            </span>
            <Button asChild variant="ghost" size="sm"><Link to="/ai"><MessagesSquare className="h-4 w-4" /> Ask Foam Guru</Link></Button>
          </>
        }
      />

      {!job ? (
        <Card className="p-8 text-center border-dashed border-border/50 text-sm text-muted-foreground">No job assigned today.</Card>
      ) : (
        <>
          <Card className="gradient-hero border-primary/20 p-5 shadow-elev">
            <div className="text-[11px] uppercase tracking-wider text-primary font-bold">Today's Job</div>
            <div className="mt-2 text-xl font-black">{customer?.name}</div>
            <div className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1 truncate"><MapPin className="h-3.5 w-3.5" />{job.address}, {job.city}</div>
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <FieldStat label="Foam" value={product?.name.split(" ")[0] ?? "—"} />
              <FieldStat label="Thickness" value={`${job.targetThicknessIn}"`} />
              <FieldStat label="Target BF" value={fmtNum(job.targetBoardFeet)} />
              <FieldStat label="Crew" value={String(job.crewIds.length)} icon={Users} />
            </div>
            <div className="mt-4 flex flex-col md:flex-row gap-2">
              <Button size="lg" className="flex-1 gradient-primary text-primary-foreground font-black text-base min-h-14" onClick={() => setStep("readiness")}>
                <AlertTriangle className="h-5 w-5" /> Run Readiness Check
              </Button>
              <Button size="lg" variant="outline" className="flex-1 min-h-14 font-bold" onClick={() => setStep("session")}>
                <Play className="h-5 w-5" /> Skip to Session
              </Button>
            </div>
          </Card>

          <Tabs value={step} onValueChange={(v) => setStep(v as typeof step)}>
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="today">Overview</TabsTrigger>
              <TabsTrigger value="readiness">Readiness</TabsTrigger>
              <TabsTrigger value="session">Session</TabsTrigger>
            </TabsList>

            <TabsContent value="today" className="mt-4"><FieldOverview job={job} /></TabsContent>
            <TabsContent value="readiness" className="mt-4"><ReadinessWizard foamType={job.foamType} onReady={() => setStep("session")} /></TabsContent>
            <TabsContent value="session" className="mt-4"><SessionRunner jobId={job.id} /></TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function FieldStat({ label, value, icon: Icon }: { label: string; value: string; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-lg bg-background/40 border border-border/50 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground flex items-center gap-1">{Icon && <Icon className="h-3 w-3" />}{label}</div>
      <div className="text-base font-bold mt-1 truncate">{value}</div>
    </div>
  );
}

function FieldOverview({ job }: { job: import("@/lib/seed").Job }) {
  return (
    <Card className="p-4 border-border/50 text-sm space-y-2">
      <div className="flex items-center justify-between"><span className="text-muted-foreground">Scope</span><StatusBadge status={job.status} /></div>
      <div>{job.scope}</div>
      <div className="text-xs text-muted-foreground">{job.notes ?? "No notes."}</div>
      <div className="pt-2 flex gap-2">
        <Button variant="outline" size="sm"><Camera className="h-4 w-4" /> Photo</Button>
        <Button variant="outline" size="sm"><StickyNote className="h-4 w-4" /> Note</Button>
      </div>
    </Card>
  );
}

function ReadinessWizard({ foamType, onReady }: { foamType: "open-cell" | "closed-cell"; onReady: () => void }) {
  const [ambient, setAmbient] = useState(78);
  const [substrate, setSubstrate] = useState(72);
  const [rh, setRh] = useState(65);
  const [aHose, setAHose] = useState(128);
  const [bHose, setBHose] = useState(128);
  const [aPsi, setAPsi] = useState(1200);
  const [bPsi, setBPsi] = useState(1220);
  const [product, setProduct] = useState("BayouSeal CC-2.0");
  const [lift, setLift] = useState(1.5);

  const r = evaluateReadiness({ ambientF: ambient, substrateF: substrate, rh, foamType, aHoseF: aHose, bHoseF: bHose, aPsi, bPsi });

  return (
    <div className="space-y-4">
      <Card className={cn("p-5 border-2", r.status === "READY" ? "border-ready/50 bg-ready/5" : r.status === "CAUTION" ? "border-caution/50 bg-caution/5" : "border-danger/50 bg-danger/5")}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Verdict</div>
            <div className={cn("text-3xl font-black mt-1", r.status === "READY" ? "text-ready" : r.status === "CAUTION" ? "text-caution" : "text-danger")}>
              {r.status.replace(/_/g, " ")}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-muted-foreground">Dew point</div>
            <div className="font-bold">{r.dewPoint.toFixed(1)}°F</div>
            <div className="text-xs text-muted-foreground mt-2">Spread</div>
            <div className={cn("font-bold", r.spread < 5 ? "text-danger" : r.spread < 8 ? "text-caution" : "text-ready")}>{r.spread.toFixed(1)}°F</div>
          </div>
        </div>
        <ul className="mt-3 space-y-1.5 text-sm">
          {r.reasons.map((rr, i) => <li key={i} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground/40 shrink-0" />{rr}</li>)}
        </ul>
        {r.status !== "DO_NOT_SPRAY" ? (
          <Button size="lg" className="w-full mt-4 gradient-primary text-primary-foreground font-black min-h-14" onClick={onReady}>
            <Play className="h-5 w-5" /> Start Spray Session
          </Button>
        ) : (
          <div className="mt-4 p-3 rounded-lg bg-danger/15 text-danger text-sm font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" /> Do not spray. Address the reasons above before continuing.
          </div>
        )}
      </Card>

      <Card className="p-5 border-border/50 space-y-4">
        <h3 className="font-bold text-sm">Conditions</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <NumField icon={Thermometer} label="Ambient (°F)" value={ambient} onChange={setAmbient} />
          <NumField icon={Thermometer} label="Substrate (°F)" value={substrate} onChange={setSubstrate} />
          <NumField icon={Droplets} label="Rel. humidity (%)" value={rh} onChange={setRh} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-xs">Foam product</Label>
            <Input value={product} onChange={(e) => setProduct(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Lift thickness (in)</Label>
            <div className="flex items-center gap-3">
              <Slider value={[lift]} min={0.5} max={4} step={0.25} onValueChange={([v]) => setLift(v)} />
              <div className="font-bold w-14 text-right">{lift.toFixed(2)}"</div>
            </div>
          </div>
        </div>
        <h3 className="font-bold text-sm pt-2">Equipment</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <NumField icon={Thermometer} label="A hose (°F)" value={aHose} onChange={setAHose} />
          <NumField icon={Thermometer} label="B hose (°F)" value={bHose} onChange={setBHose} />
          <NumField icon={Gauge} label="A pressure (psi)" value={aPsi} onChange={setAPsi} />
          <NumField icon={Gauge} label="B pressure (psi)" value={bPsi} onChange={setBPsi} />
        </div>
        <p className="text-[11px] text-muted-foreground flex items-start gap-1"><Info className="h-3 w-3 mt-0.5" /> Dew point calculated with the Magnus formula. Substrate-to-dew spread should be ≥ 5°F. Manufacturer TDS overrides these defaults.</p>
      </Card>
    </div>
  );
}

function NumField({ icon: Icon, label, value, onChange }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div>
      <Label className="text-xs flex items-center gap-1"><Icon className="h-3 w-3" />{label}</Label>
      <Input type="number" value={value} onChange={(e) => onChange(+e.target.value)} className="text-lg font-bold" />
    </div>
  );
}

function SessionRunner({ jobId }: { jobId: string }) {
  const { state } = useStore();
  const job = state.jobs.find((j) => j.id === jobId)!;
  const crew = job.crewIds.map((id) => state.crew.find((c) => c.id === id)).filter(Boolean) as import("@/lib/seed").CrewMember[];
  const [running, setRunning] = useState(false);
  const [sessionSec, setSessionSec] = useState(0);
  const [rotSec, setRotSec] = useState(0);
  const ROT = 30 * 60;
  const [sprayerIdx, setSprayerIdx] = useState(0);
  const [gallonsA, setGallonsA] = useState(0);
  const [gallonsB, setGallonsB] = useState(0);
  const [bf, setBf] = useState(0);
  const [aPsi, setAPsi] = useState(1200);
  const [bPsi, setBPsi] = useState(1220);
  const [note, setNote] = useState("");
  const [events, setEvents] = useState<{ at: string; kind: string; note: string }[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) {
      timer.current = setInterval(() => { setSessionSec((s) => s + 1); setRotSec((s) => s + 1); }, 1000);
      return () => { if (timer.current) clearInterval(timer.current); };
    }
  }, [running]);

  useEffect(() => {
    if (rotSec >= ROT && crew.length > 1) {
      const next = (sprayerIdx + 1) % crew.length;
      setSprayerIdx(next);
      setRotSec(0);
      toast(`Rotation: ${crew[next]?.name} takes the gun`);
      setEvents((e) => [{ at: new Date().toISOString(), kind: "rotation", note: `Sprayer swap to ${crew[next]?.name}` }, ...e]);
    }
  }, [rotSec, ROT, crew, sprayerIdx]);

  const theoreticalBfPerGal = 35;
  const gallons = gallonsA + gallonsB;
  const actualBfPerGal = gallons > 0 ? bf / gallons : 0;
  const yieldPct = theoreticalBfPerGal > 0 ? Math.min(120, (actualBfPerGal / theoreticalBfPerGal) * 100) : 0;
  const waste = Math.max(0, 100 - yieldPct);
  const psiDelta = Math.abs(aPsi - bPsi);
  const remainingGal = 110 - gallons;

  const log = (kind: string, msg: string) => { setEvents((e) => [{ at: new Date().toISOString(), kind, note: msg }, ...e]); toast(msg); };

  return (
    <div className="space-y-4">
      <Card className={cn("p-5 border-2", running ? "border-primary/60 bg-primary/5 shadow-glow" : "border-border/50")}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Session timer</div>
            <div className="text-4xl md:text-5xl font-black tabular-nums mt-1">{fmtTime(sessionSec)}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-bold">Rotation</div>
            <div className={cn("text-3xl font-black tabular-nums mt-1", rotSec > ROT - 60 ? "text-caution" : "text-primary")}>{fmtTime(Math.max(0, ROT - rotSec))}</div>
          </div>
        </div>
        <div className="mt-3">
          <Progress value={(rotSec / ROT) * 100} />
          <div className="mt-2 flex items-center justify-between text-xs">
            <div>Sprayer: <span className="font-bold text-primary">{crew[sprayerIdx]?.name ?? "Solo"}</span></div>
            {crew.length > 1 && <div className="text-muted-foreground">Next: {crew[(sprayerIdx + 1) % crew.length]?.name}</div>}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {!running ? (
            <Button size="lg" className="col-span-2 gradient-primary text-primary-foreground font-black text-base min-h-14" onClick={() => { setRunning(true); log("start", "Spray session started"); }}>
              <Play className="h-5 w-5" /> Start Spray Session
            </Button>
          ) : (
            <>
              <Button size="lg" variant="outline" className="min-h-14 font-bold" onClick={() => { setRunning(false); log("pause", "Paused"); }}><Pause className="h-5 w-5" /> Pause</Button>
              <Button size="lg" variant="destructive" className="min-h-14 font-bold" onClick={() => { setRunning(false); log("stop", "Session ended"); }}><Square className="h-5 w-5" /> End</Button>
            </>
          )}
        </div>
      </Card>

      <Card className="p-4 border-border/50">
        <h3 className="font-bold text-sm mb-3">Production</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
          <Metric label="Board feet" value={fmtNum(bf)} />
          <Metric label="Gallons A" value={String(gallonsA)} />
          <Metric label="Gallons B" value={String(gallonsB)} />
          <Metric label="BF / gal" value={actualBfPerGal.toFixed(1)} />
          <Metric label="Yield" value={fmtPct(yieldPct, 0)} tone="primary" />
          <Metric label="Waste" value={fmtPct(waste, 0)} tone={waste > 15 ? "danger" : undefined} />
          <Metric label="A/B Δ" value={`${psiDelta} psi`} tone={psiDelta > 200 ? "danger" : psiDelta > 100 ? "caution" : undefined} />
          <Metric label="Remaining" value={`${remainingGal} gal`} />
        </div>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2">
          <QuickBtn onClick={() => { setGallonsA((v) => v + 5); log("gal", "+5 gal A logged"); }}>+5 A</QuickBtn>
          <QuickBtn onClick={() => { setGallonsB((v) => v + 5); log("gal", "+5 gal B logged"); }}>+5 B</QuickBtn>
          <QuickBtn onClick={() => { setBf((v) => v + 200); log("bf", "+200 bf installed"); }}>+200 BF</QuickBtn>
          <QuickBtn onClick={() => { const a = Math.round(1180 + Math.random() * 40), b = Math.round(1180 + Math.random() * 60); setAPsi(a); setBPsi(b); log("read", `Readings A:${a} B:${b}`); }}>
            Log readings
          </QuickBtn>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 border-border/50">
          <h3 className="font-bold text-sm mb-3">Log a note / issue</h3>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Reactor threw temp fault at 42 min" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => { if (!note) return toast.error("Add a note first"); log("note", note); setNote(""); }}><StickyNote className="h-4 w-4" /> Save note</Button>
            <Button variant="destructive" size="sm" onClick={() => { log("issue", note || "Issue flagged"); setNote(""); }}><AlertTriangle className="h-4 w-4" /> Flag issue</Button>
            <Button variant="outline" size="sm" onClick={() => log("photo", "Photo captured")}><Camera className="h-4 w-4" /> Photo</Button>
            <Button variant="outline" size="sm" onClick={() => log("material", "Material change logged")}><RotateCw className="h-4 w-4" /> Material change</Button>
          </div>
        </Card>
        <Card className="p-4 border-border/50">
          <h3 className="font-bold text-sm mb-3">Event log</h3>
          <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
            {events.length === 0 && <div className="text-muted-foreground">No events yet.</div>}
            {events.map((ev, i) => (
              <div key={i} className="flex items-start gap-2 py-1 border-b border-border/40">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground w-16 shrink-0">{new Date(ev.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                <span className="font-semibold w-20 shrink-0">{ev.kind}</span>
                <span className="min-w-0 truncate">{ev.note}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {!running && sessionSec > 0 && (
        <Card className="p-5 border-primary/40 bg-primary/5">
          <h3 className="font-black text-lg">Session summary</h3>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <Metric label="Duration" value={fmtTime(sessionSec)} />
            <Metric label="Board feet" value={fmtNum(bf)} />
            <Metric label="Yield" value={fmtPct(yieldPct, 0)} tone="primary" />
            <Metric label="Waste" value={fmtPct(waste, 0)} />
          </div>
          <p className="text-xs text-muted-foreground mt-3">Complete closeout on the job detail page to finalize.</p>
        </Card>
      )}
    </div>
  );
}

function QuickBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <Button variant="outline" className="min-h-12 font-bold" onClick={onClick}>{children}</Button>;
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: "primary" | "danger" | "caution" }) {
  const cls = tone === "primary" ? "text-primary" : tone === "danger" ? "text-danger" : tone === "caution" ? "text-caution" : "";
  return (
    <div className="rounded-lg bg-surface-2 border border-border/50 p-2.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn("text-base font-black mt-0.5", cls)}>{value}</div>
    </div>
  );
}

function fmtTime(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
