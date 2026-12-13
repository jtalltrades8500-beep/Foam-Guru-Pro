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
  const { state, set, syncStatus } = useStore();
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
        subtitle={!online ? "Offline — saved locally; not synced" : syncStatus === "synced" ? "Online — changes synced" : syncStatus === "syncing" ? "Online — syncing changes" : "Online — sync needs attention"}
        actions={
          <>
            <span className={cn("inline-flex items-center gap-1 text-xs px-2 py-1 rounded-md border", online && syncStatus === "synced" ? "text-ready border-ready/40 bg-ready/10" : "text-caution border-caution/40 bg-caution/10")}>
              {online ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {!online ? "Offline" : syncStatus === "synced" ? "Synced" : syncStatus === "syncing" ? "Syncing" : "Local only"}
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
            <TabsContent value="readiness" className="mt-4">
              <ReadinessWizard
                foamType={job.foamType}
                thresholds={state.settings.thresholds}
                onSave={(readinessCheck) => {
                  set((s) => ({ ...s, jobs: s.jobs.map((j) => j.id === job.id ? { ...j, readinessCheck } : j) }));
                  if (readinessCheck.status === "DO_NOT_SPRAY" && state.settings.notifications.readinessFail) {
                    toast.error("Readiness failed. Do not spray until conditions are corrected.");
                  } else {
                    toast.success("Readiness readings saved to the job.");
                  }
                }}
                onReady={() => setStep("session")}
              />
            </TabsContent>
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
      <div className="pt-2 text-xs text-muted-foreground">Start a session to record production, notes, issues, and job photos.</div>
    </Card>
  );
}

function ReadinessWizard({
  foamType, thresholds, onSave, onReady,
}: {
  foamType: "open-cell" | "closed-cell";
  thresholds: { dewPointSpreadF: number; pressureDeltaPsi: number; hoseDeltaF: number };
  onSave: (value: NonNullable<import("@/lib/seed").Job["readinessCheck"]>) => void;
  onReady: () => void;
}) {
  const [ambient, setAmbient] = useState(78);
  const [substrate, setSubstrate] = useState(72);
  const [rh, setRh] = useState(65);
  const [aHose, setAHose] = useState(128);
  const [bHose, setBHose] = useState(128);
  const [aPsi, setAPsi] = useState(1200);
  const [bPsi, setBPsi] = useState(1220);
  const [product, setProduct] = useState("BayouSeal CC-2.0");
  const [lift, setLift] = useState(1.5);

  const readings = { ambientF: ambient, substrateF: substrate, rh, aHoseF: aHose, bHoseF: bHose, aPsi, bPsi };
  const r = evaluateReadiness({ ...readings, foamType, thresholds });
  const save = () => onSave({ ...readings, status: r.status, checkedAt: new Date().toISOString() });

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
            <div className={cn("font-bold", r.spread < thresholds.dewPointSpreadF ? "text-danger" : r.spread < thresholds.dewPointSpreadF + 3 ? "text-caution" : "text-ready")}>{r.spread.toFixed(1)}°F</div>
          </div>
        </div>
        <ul className="mt-3 space-y-1.5 text-sm">
          {r.reasons.map((rr, i) => <li key={i} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground/40 shrink-0" />{rr}</li>)}
        </ul>
        {r.status !== "DO_NOT_SPRAY" ? (
          <Button size="lg" className="w-full mt-4 gradient-primary text-primary-foreground font-black min-h-14" onClick={() => { save(); onReady(); }}>
            <Play className="h-5 w-5" /> Start Spray Session
          </Button>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="p-3 rounded-lg bg-danger/15 text-danger text-sm font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Do not spray. Address the reasons above before continuing.
            </div>
            <Button variant="outline" className="w-full" onClick={save}>Save failed readings</Button>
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
        <p className="text-[11px] text-muted-foreground flex items-start gap-1"><Info className="h-3 w-3 mt-0.5" /> Dew point calculated with the Magnus formula. Current team minimum spread: {thresholds.dewPointSpreadF}°F. Manufacturer TDS overrides these defaults.</p>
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
  const { state, set } = useStore();
  const job = state.jobs.find((j) => j.id === jobId)!;
  const product = state.products.find((p) => p.id === job.productId);
  const crew = job.crewIds.map((id) => state.crew.find((c) => c.id === id)).filter(Boolean) as import("@/lib/seed").CrewMember[];
  const jobSessions = state.sessions.filter((session) => session.jobId === jobId);
  const latestSegment = [...jobSessions].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).slice(-1)[0];
  const activeSegment = [...jobSessions].reverse().find((session) => !session.endedAt);
  const latestStopped = latestSegment?.events.slice(-1)[0]?.kind === "stop";
  const [groupId, setGroupId] = useState<string | null>(() =>
    activeSegment?.sessionGroupId ?? (!latestStopped ? latestSegment?.sessionGroupId ?? null : null),
  );
  const [tick, setTick] = useState(Date.now());
  const [rotSec, setRotSec] = useState(() => activeSegment?.rotationStartedAt
    ? Math.max(0, Math.floor((Date.now() - new Date(activeSegment.rotationStartedAt).getTime()) / 1000))
    : 0);
  const [sprayerIdx, setSprayerIdx] = useState(0);
  const [equipmentId, setEquipmentId] = useState(activeSegment?.equipmentId ?? state.equipment[0]?.id ?? "");
  const [aPsi, setAPsi] = useState(1200);
  const [bPsi, setBPsi] = useState(1220);
  const [note, setNote] = useState("");
  const photoInput = useRef<HTMLInputElement>(null);
  const ROT = 30 * 60;
  const running = !!activeSegment;

  const visibleGroupId = groupId ?? latestSegment?.sessionGroupId;
  const groupSessions = visibleGroupId ? jobSessions.filter((session) => session.sessionGroupId === visibleGroupId) : [];
  const allJobSessions = jobSessions;
  const gallonsA = groupSessions.reduce((sum, session) => sum + session.gallonsA, 0);
  const gallonsB = groupSessions.reduce((sum, session) => sum + session.gallonsB, 0);
  const bf = groupSessions.reduce((sum, session) => sum + session.boardFeet, 0);
  const gallons = gallonsA + gallonsB;
  const sessionSec = groupSessions.reduce((sum, session) => {
    const start = new Date(session.startedAt).getTime();
    const end = session.endedAt ? new Date(session.endedAt).getTime() : tick;
    return sum + Math.max(0, Math.floor((end - start) / 1000));
  }, 0);
  const eventLog = groupSessions.flatMap((session) => session.events).sort((a, b) => b.at.localeCompare(a.at));
  const theoreticalBfPerGal = (product?.theoreticalBfPerSet ?? 3850) / 110;
  const actualBfPerGal = gallons > 0 ? bf / gallons : 0;
  const yieldPct = theoreticalBfPerGal > 0 ? Math.min(120, (actualBfPerGal / theoreticalBfPerGal) * 100) : 0;
  const waste = Math.max(0, 100 - yieldPct);
  const psiDelta = Math.abs(aPsi - bPsi);
  const remainingGal = state.materials.filter((lot) => lot.productId === job.productId).reduce((sum, lot) => sum + lot.gallonsRemaining, 0);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setTick(Date.now());
      setRotSec((seconds) => seconds + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (rotSec < ROT || crew.length < 2 || !activeSegment) return;
    const next = (sprayerIdx + 1) % crew.length;
    const at = new Date().toISOString();
    const employeeId = crew[next]?.employeeId;
    setSprayerIdx(next);
    setRotSec(0);
    set((s) => ({
      ...s,
      sessions: s.sessions.map((session) => {
        if (session.id !== activeSegment.id) return session;
        const laborEntries = [...(session.laborEntries ?? [])];
        const openEntry = laborEntries[laborEntries.length - 1];
        if (openEntry && !openEntry.endedAt) laborEntries[laborEntries.length - 1] = { ...openEntry, endedAt: at };
        if (employeeId) laborEntries.push({ employeeId, startedAt: at });
        return {
          ...session,
          currentSprayerId: employeeId,
          rotationStartedAt: at,
          laborEntries,
          events: [...session.events, { at, kind: "rotation", note: `Sprayer swap to ${crew[next]?.name}` }],
        };
      }),
    }));
    toast(`Rotation: ${crew[next]?.name} takes the gun`);
  }, [rotSec, ROT, crew, sprayerIdx, activeSegment, set]);

  function startSession() {
    const now = new Date().toISOString();
    const group = groupId ?? `session-${crypto.randomUUID()}`;
    const employeeId = crew[sprayerIdx]?.employeeId;
    const session = {
      id: `session-segment-${crypto.randomUUID()}`,
      sessionGroupId: group,
      jobId,
      startedAt: now,
      events: [{ at: now, kind: "start", note: "Spray session started" }],
      gallonsA: 0,
      gallonsB: 0,
      boardFeet: 0,
      currentSprayerId: employeeId,
      rotationStartedAt: now,
      equipmentId,
      laborEntries: employeeId ? [{ employeeId, startedAt: now }] : [],
    };
    set((s) => ({
      ...s,
      sessions: [...s.sessions, session],
      jobs: s.jobs.map((item) => item.id === jobId && !item.fieldSessionBaseline
        ? { ...item, fieldSessionBaseline: { boardFeet: item.boardFeetInstalled ?? 0, gallons: item.gallonsUsed ?? 0 } }
        : item),
    }));
    setGroupId(group);
    setRotSec(0);
    toast.success("Spray session started");
  }

  function closeSegment(kind: "pause" | "stop") {
    const at = new Date().toISOString();
    set((s) => {
      const current = [...s.sessions].reverse().find((session) => session.jobId === jobId && !session.endedAt);
      if (!current) return s;
      const elapsed = Math.max(0, Math.floor((Date.now() - new Date(current.startedAt).getTime()) / 1000));
      const equipment = s.equipment.map((item) => item.id === current.equipmentId
        ? {
            ...item,
            runtimeHours: item.runtimeHours + elapsed / 3600,
            status: item.status === "needs_repair" ? item.status : item.runtimeHours + elapsed / 3600 >= item.nextServiceHours ? "service_due" as const : item.status,
          }
        : item);
      const sessions = s.sessions.map((session) => {
        if (session.id !== current.id) return session;
        const laborEntries = [...(session.laborEntries ?? [])];
        const openEntry = laborEntries[laborEntries.length - 1];
        if (openEntry && !openEntry.endedAt) laborEntries[laborEntries.length - 1] = { ...openEntry, endedAt: at };
        return {
          ...session,
          endedAt: at,
          durationSeconds: elapsed,
          laborEntries,
          events: [...session.events, { at, kind, note: kind === "pause" ? "Session paused" : "Session ended" }],
        };
      });
      return { ...s, equipment, sessions };
    });
    setTick(Date.now());
    setRotSec(0);
    if (kind === "stop") setGroupId(null);
    toast.success(kind === "pause" ? "Session paused and saved" : "Session ended and saved");
  }

  function recordEvent(kind: string, message: string, delta: { gallonsA?: number; gallonsB?: number; boardFeet?: number } = {}) {
    if (!activeSegment) {
      toast.error("Start a spray session before logging production.");
      return;
    }
    const extraGallons = (delta.gallonsA ?? 0) + (delta.gallonsB ?? 0);
    const available = state.materials.filter((lot) => lot.productId === job.productId).reduce((sum, lot) => sum + lot.gallonsRemaining, 0);
    const shortage = extraGallons > available;
    const at = new Date().toISOString();
    set((s) => {
      const sessions = s.sessions.map((session) => session.id === activeSegment.id
        ? {
            ...session,
            gallonsA: session.gallonsA + (delta.gallonsA ?? 0),
            gallonsB: session.gallonsB + (delta.gallonsB ?? 0),
            boardFeet: session.boardFeet + (delta.boardFeet ?? 0),
            events: [...session.events, { at, kind, note: message }],
          }
        : session);
      let toDeduct = extraGallons;
      const matchingLots = s.materials.filter((lot) => lot.productId === job.productId).sort((a, b) => a.received.localeCompare(b.received));
      const deductions = new Map<string, number>();
      for (const lot of matchingLots) {
        const amount = Math.min(lot.gallonsRemaining, toDeduct);
        deductions.set(lot.id, amount);
        toDeduct -= amount;
      }
      const materials = s.materials.map((lot) => ({ ...lot, gallonsRemaining: Math.max(0, lot.gallonsRemaining - (deductions.get(lot.id) ?? 0)) }));
      const totals = sessions.filter((session) => session.jobId === jobId).reduce((acc, session) => ({
        gallons: acc.gallons + session.gallonsA + session.gallonsB,
        boardFeet: acc.boardFeet + session.boardFeet,
      }), { gallons: 0, boardFeet: 0 });
      const productInfo = s.products.find((item) => item.id === job.productId);
      return {
        ...s,
        materials,
        sessions,
        jobs: s.jobs.map((item) => {
          if (item.id !== jobId) return item;
          const baseline = item.fieldSessionBaseline ?? { boardFeet: item.boardFeetInstalled ?? 0, gallons: item.gallonsUsed ?? 0 };
          const totalGallons = baseline.gallons + totals.gallons;
          const totalBoardFeet = baseline.boardFeet + totals.boardFeet;
          const theoreticalPerGal = (productInfo?.theoreticalBfPerSet ?? 3850) / 110;
          return {
            ...item,
            fieldSessionBaseline: baseline,
            gallonsUsed: totalGallons,
            boardFeetInstalled: totalBoardFeet,
            yieldPct: totalGallons > 0 ? Math.min(120, totalBoardFeet / totalGallons / theoreticalPerGal * 100) : item.yieldPct,
          };
        }),
      };
    });
    if (shortage) toast.warning("Production was saved, but inventory was insufficient; stock was reduced to zero.");
    else toast(message);
  }

  async function attachPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file.");
    if (file.size > 12 * 1024 * 1024) return toast.error("Image must be 12 MB or smaller.");
    try {
      const dataUrl = await compressPhoto(file);
      set((s) => ({
        ...s,
        jobs: s.jobs.map((item) => item.id === jobId ? {
          ...item,
          photos: [...(item.photos ?? []), dataUrl],
          closeoutChecklist: { ...item.closeoutChecklist, photos: true },
        } : item),
        sessions: activeSegment ? s.sessions.map((session) => session.id === activeSegment.id
          ? { ...session, events: [...session.events, { at: new Date().toISOString(), kind: "photo", note: "Photo attached to job" }] }
          : session) : s.sessions,
      }));
      toast.success("Photo attached to job");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read the photo.");
    }
  }

  const groupEvents = eventLog;
  const jobSessionDuration = allJobSessions.reduce((sum, session) => {
    if (session.endedAt) return sum + Math.max(0, new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime());
    return sum + Math.max(0, tick - new Date(session.startedAt).getTime());
  }, 0);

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
        <div className="mt-3 grid gap-1.5">
          <Label className="text-xs">Equipment in use</Label>
          <Select value={equipmentId} onValueChange={setEquipmentId} disabled={running}>
            <SelectTrigger><SelectValue placeholder="Choose equipment" /></SelectTrigger>
            <SelectContent>{state.equipment.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {!running ? (
            <Button size="lg" className="col-span-2 gradient-primary text-primary-foreground font-black text-base min-h-14" onClick={startSession}>
              <Play className="h-5 w-5" /> {groupId ? "Resume Spray Session" : "Start Spray Session"}
            </Button>
          ) : (
            <>
              <Button size="lg" variant="outline" className="min-h-14 font-bold" onClick={() => closeSegment("pause")}><Pause className="h-5 w-5" /> Pause</Button>
              <Button size="lg" variant="destructive" className="min-h-14 font-bold" onClick={() => closeSegment("stop")}><Square className="h-5 w-5" /> End</Button>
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
          <Metric label="A/B Δ" value={`${psiDelta} psi`} tone={psiDelta > state.settings.thresholds.pressureDeltaPsi ? "danger" : psiDelta > state.settings.thresholds.pressureDeltaPsi / 2 ? "caution" : undefined} />
          <Metric label="Available product" value={`${fmtNum(remainingGal)} gal`} />
        </div>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2">
          <QuickBtn disabled={!running} onClick={() => recordEvent("gal", "+5 gal A logged", { gallonsA: 5 })}>+5 A</QuickBtn>
          <QuickBtn disabled={!running} onClick={() => recordEvent("gal", "+5 gal B logged", { gallonsB: 5 })}>+5 B</QuickBtn>
          <QuickBtn disabled={!running} onClick={() => recordEvent("bf", "+200 bf installed", { boardFeet: 200 })}>+200 BF</QuickBtn>
          <QuickBtn disabled={!running} onClick={() => recordEvent("read", `Readings A:${aPsi} B:${bPsi}`)}>Log readings</QuickBtn>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Input aria-label="A pressure in psi" type="number" value={aPsi} onChange={(e) => setAPsi(Number(e.target.value))} />
          <Input aria-label="B pressure in psi" type="number" value={bPsi} onChange={(e) => setBPsi(Number(e.target.value))} />
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 border-border/50">
          <h3 className="font-bold text-sm mb-3">Log a note / issue</h3>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Reactor threw temp fault at 42 min" />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button disabled={!running} variant="outline" size="sm" onClick={() => { if (!note.trim()) return toast.error("Add a note first"); recordEvent("note", note.trim()); setNote(""); }}><StickyNote className="h-4 w-4" /> Save note</Button>
            <Button disabled={!running} variant="destructive" size="sm" onClick={() => { recordEvent("issue", note.trim() || "Issue flagged"); setNote(""); }}><AlertTriangle className="h-4 w-4" /> Flag issue</Button>
            <Button disabled={!running} variant="outline" size="sm" onClick={() => photoInput.current?.click()}><Camera className="h-4 w-4" /> Attach photo</Button>
            <Button disabled={!running} variant="outline" size="sm" onClick={() => recordEvent("material", "Material change logged")}><RotateCw className="h-4 w-4" /> Material change</Button>
            <input ref={photoInput} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void attachPhoto(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        </Card>
        <Card className="p-4 border-border/50">
          <h3 className="font-bold text-sm mb-3">Event log</h3>
          <div className="space-y-1.5 max-h-56 overflow-y-auto text-xs">
            {groupEvents.length === 0 && <div className="text-muted-foreground">No events yet.</div>}
            {groupEvents.map((ev, i) => (
              <div key={`${ev.at}-${i}`} className="flex items-start gap-2 py-1 border-b border-border/40">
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
            <Metric label="Session duration" value={fmtTime(sessionSec)} />
            <Metric label="Job time logged" value={`${(jobSessionDuration / 3600000).toFixed(1)} h`} />
            <Metric label="Board feet" value={fmtNum(bf)} />
            <Metric label="Yield" value={fmtPct(yieldPct, 0)} tone="primary" />
          </div>
          <p className="text-xs text-muted-foreground mt-3">Production and labor sessions are saved to this job and payroll.</p>
        </Card>
      )}
    </div>
  );
}

async function compressPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 1280 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function QuickBtn({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return <Button variant="outline" className="min-h-12 font-bold" onClick={onClick} disabled={disabled}>{children}</Button>;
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
