import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { fmtMoney, fmtNum, fmtPct } from "@/lib/calc";
import { ArrowLeft, MapPin, Phone, Mail, Play, Signature, CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Job } from "@/lib/seed";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/jobs/$jobId")({
  head: ({ params }) => ({ meta: [{ title: `Job ${params.jobId} — Foam Guru` }] }),
  component: JobDetail,
  notFoundComponent: () => (
    <div className="p-8 text-center text-muted-foreground">Job not found. <Link to="/jobs" className="text-primary underline">Back to jobs</Link></div>
  ),
});

function JobDetail() {
  const { jobId } = Route.useParams();
  const { state, set } = useStore();
  const navigate = useNavigate();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  const canEdit = isOwner || state.role === "field";
  const job = state.jobs.find((j) => j.id === jobId);
  if (!job) throw notFound();
  const customer = state.customers.find((c) => c.id === job.customerId);
  const product = state.products.find((p) => p.id === job.productId);
  const crew = job.crewIds.map((id) => state.crew.find((c) => c.id === id)).filter(Boolean);
  const sessionEvents = state.sessions
    .filter((session) => session.jobId === job.id)
    .flatMap((session) => session.events)
    .sort((a, b) => b.at.localeCompare(a.at));
  const closeout = job.closeoutChecklist ?? {};
  const [editOpen, setEditOpen] = useState(false);
  const [signatureOpen, setSignatureOpen] = useState(false);
  const [actualCost, setActualCost] = useState(job.actualCost?.toString() ?? "");
  const items = [
    { id: "photos", label: "Photos of all sprayed areas" },
    { id: "walkthrough", label: "Customer walk-through complete" },
    { id: "cleanup", label: "Trim / patch cleanup done" },
    { id: "materials", label: "Material used logged" },
    { id: "signature", label: "Customer signature captured" },
  ];
  const done = items.filter((item) => item.id === "signature" ? !!job.signatureDataUrl : !!closeout[item.id]).length;

  return (
    <div className="space-y-5">

      <Button asChild variant="ghost" size="sm" className="mb-1"><Link to="/jobs"><ArrowLeft className="h-4 w-4" /> All jobs</Link></Button>
      <PageHeader
        title={`${job.code} — ${customer?.name}`}
        subtitle={`${job.address}, ${job.city}`}
        actions={
          <>
            <StatusBadge status={job.status} />
            <Button asChild variant="outline" size="sm"><Link to="/field">Open in field</Link></Button>
            {canEdit && (
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4" /> Edit
              </Button>
            )}
            {job.status !== "in_progress" && (
              <Button size="sm" className="gradient-primary text-primary-foreground font-bold"
                onClick={() => { set((s) => ({ ...s, jobs: s.jobs.map((j) => j.id === job.id ? { ...j, status: "in_progress" } : j) })); toast.success("Job started"); }}>
                <Play className="h-4 w-4" /> Start job
              </Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 border-border/50 lg:col-span-1">
          <h3 className="font-bold text-sm mb-3">Customer</h3>
          <div className="font-semibold">{customer?.name}</div>
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><MapPin className="h-3 w-3" />{customer?.address}</div>
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Phone className="h-3 w-3" />{customer?.phone}</div>
          <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><Mail className="h-3 w-3" />{customer?.email}</div>
        </Card>
        <Card className="p-4 border-border/50 lg:col-span-2">
          <h3 className="font-bold text-sm mb-3">Scope</h3>
          <div className="text-sm">{job.scope}</div>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <Mini label="Foam" value={product?.name ?? "—"} />
            <Mini label="Target thickness" value={`${job.targetThicknessIn}"`} />
            <Mini label="Target board feet" value={fmtNum(job.targetBoardFeet)} />
            {isOwner && <Mini label="Quoted" value={fmtMoney(job.quotedPrice)} />}
          </div>
          <div className="mt-4 text-xs text-muted-foreground">
            Crew: {crew.map((c) => c?.name).join(", ") || "Unassigned"}
          </div>
        </Card>
      </div>

      <Tabs defaultValue="overview">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="readiness">Readiness</TabsTrigger>
          <TabsTrigger value="production">Production</TabsTrigger>
          <TabsTrigger value="materials">Materials</TabsTrigger>
          <TabsTrigger value="photos">Photos</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          {isOwner && <TabsTrigger value="profit">Profit</TabsTrigger>}
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <Card className="p-5 border-border/50 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Mini label="Board feet installed" value={fmtNum(job.boardFeetInstalled ?? 0)} />
              <Mini label="Gallons used" value={String(job.gallonsUsed ?? 0)} />
              <Mini label="Yield" value={fmtPct(job.yieldPct ?? 0, 0)} tone="primary" />
              <Mini label="Progress" value={`${Math.round(((job.boardFeetInstalled ?? 0) / job.targetBoardFeet) * 100)}%`} />
            </div>
            <Progress value={((job.boardFeetInstalled ?? 0) / job.targetBoardFeet) * 100} />
          </Card>
        </TabsContent>

        <TabsContent value="readiness" className="mt-4">
          <Card className="p-5 border-border/50 text-sm">
            {job.readinessCheck ? (
              <div className="space-y-2">
                <div className="font-semibold">Last check: {job.readinessCheck.status.replaceAll("_", " ")} · {new Date(job.readinessCheck.checkedAt).toLocaleString()}</div>
                <div className="text-muted-foreground">Ambient {job.readinessCheck.ambientF}°F · Substrate {job.readinessCheck.substrateF}°F · RH {job.readinessCheck.rh}%</div>
                <div className="text-muted-foreground">Hoses {job.readinessCheck.aHoseF}°F / {job.readinessCheck.bHoseF}°F · Pressure {job.readinessCheck.aPsi} / {job.readinessCheck.bPsi} psi</div>
              </div>
            ) : <p className="text-muted-foreground">No readings saved. Run the readiness wizard in <Link to="/field" className="text-primary underline">Field Mode</Link>.</p>}
          </Card>
        </TabsContent>

        <TabsContent value="production" className="mt-4">
          <Card className="p-5 border-border/50 text-sm space-y-3">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Mini label="Theoretical bf/gal" value={product ? String(Math.round(product.theoreticalBfPerSet / 110)) : "—"} />
              <Mini label="Actual bf/gal" value={String(Math.round((job.boardFeetInstalled ?? 0) / Math.max(1, (job.gallonsUsed ?? 1))))} />
              <Mini label="Waste %" value={fmtPct(100 - (job.yieldPct ?? 100), 0)} />
              <Mini label="Last pressure Δ" value={job.readinessCheck ? `${Math.abs(job.readinessCheck.aPsi - job.readinessCheck.bPsi)} psi` : "—"} />
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="materials" className="mt-4">
          <Card className="p-5 border-border/50 text-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold">{product?.name}</div>
                <div className="text-xs text-muted-foreground">
                  {state.materials.filter((lot) => lot.productId === job.productId).length
                    ? `${state.materials.filter((lot) => lot.productId === job.productId).length} matching lot(s) · ${job.gallonsUsed ?? 0} gal consumed`
                    : `No matching inventory lots · ${job.gallonsUsed ?? 0} gal recorded`}
                </div>
              </div>
              {isOwner && (
                <div className="text-right"><div className="text-xs text-muted-foreground">Recorded cost</div><div className="font-bold">{job.actualCost == null ? "Not entered" : fmtMoney(job.actualCost)}</div></div>
              )}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="photos" className="mt-4">
          <Card className="p-5 border-border/50">
            {job.photos?.length ? <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {job.photos.map((photo, index) => <img key={index} src={photo} alt={`Job photo ${index + 1}`} className="w-full aspect-video rounded-md object-cover" />)}
            </div> : <div className="text-center text-sm text-muted-foreground">No photos attached yet.</div>}
            {job.signatureDataUrl && <div className="mt-4 border-t pt-4"><div className="text-xs text-muted-foreground mb-2">Customer signature</div><img src={job.signatureDataUrl} alt="Customer signature" className="max-h-24 bg-white rounded p-2" /></div>}
          </Card>
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <Card className="p-5 border-border/50 text-sm">
            <div className="whitespace-pre-wrap">{job.notes || "No job notes."}</div>
            <div className="mt-4 space-y-2 border-t border-border/50 pt-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Field session log</div>
              {sessionEvents.length === 0 ? <div className="text-muted-foreground">No field events logged.</div> : sessionEvents.map((event, index) => (
                <div key={`${event.at}-${index}`} className="flex gap-3 border-b border-border/40 py-1.5">
                  <span className="shrink-0 text-xs text-muted-foreground">{new Date(event.at).toLocaleString()}</span>
                  <span className="shrink-0 text-xs font-semibold">{event.kind}</span>
                  <span className="min-w-0 break-words">{event.note}</span>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        {isOwner && (
          <TabsContent value="profit" className="mt-4">
            <Card className="p-5 border-border/50">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <Mini label="Revenue" value={fmtMoney(job.quotedPrice)} />
                <Mini label="Actual cost" value={job.actualCost == null ? "Not entered" : fmtMoney(job.actualCost)} />
                <Mini label="Gross profit" value={job.actualCost == null ? "—" : fmtMoney(job.quotedPrice - job.actualCost)} tone="primary" />
              </div>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      <Card className="p-5 border-border/50">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold">Closeout checklist</h3>
          <span className="text-xs text-muted-foreground">{done} of {items.length}</span>
        </div>
        <div className="space-y-2">
          {items.map((it) => (
            <label key={it.id} className="flex items-center gap-2 text-sm cursor-pointer">
              <Checkbox
                checked={it.id === "signature" ? !!job.signatureDataUrl : !!closeout[it.id]}
                disabled={it.id === "signature"}
                onCheckedChange={(v) => set((s) => ({ ...s, jobs: s.jobs.map((j) => j.id === job.id ? { ...j, closeoutChecklist: { ...j.closeoutChecklist, [it.id]: !!v } } : j) }))}
              />
              <span className={(it.id === "signature" ? !!job.signatureDataUrl : closeout[it.id]) ? "line-through text-muted-foreground" : ""}>{it.label}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-col md:flex-row gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setSignatureOpen(true)}><Signature className="h-4 w-4" /> {job.signatureDataUrl ? "Update customer signature" : "Capture customer signature"}</Button>
          {isOwner && <label className="flex flex-1 items-center gap-2 text-sm"><span>Actual job cost ($)</span><Input type="number" min="0" step="0.01" value={actualCost} onChange={(e) => setActualCost(e.target.value)} /></label>}
          <Button
            className="flex-1 gradient-primary text-primary-foreground font-bold"
            disabled={done < items.length}
            onClick={() => {
              const parsedCost = actualCost.trim() === "" ? undefined : Number(actualCost);
              if (parsedCost !== undefined && (!Number.isFinite(parsedCost) || parsedCost < 0)) return toast.error("Actual cost must be a non-negative number.");
              set((s) => ({ ...s, jobs: s.jobs.map((j) => j.id === job.id ? {
                ...j,
                status: "completed",
                completedAt: new Date().toISOString(),
                ...(parsedCost === undefined ? {} : { actualCost: parsedCost }),
              } : j) }));
              toast.success(parsedCost === undefined ? "Job closed. Add actual cost in Profit when available." : "Job closed out");
            }}
          >
            <CheckCircle2 className="h-4 w-4" /> Close job
          </Button>
        </div>
      </Card>

      <SignatureDialog
        open={signatureOpen}
        onOpenChange={setSignatureOpen}
        onSave={(signatureDataUrl) => {
          set((s) => ({ ...s, jobs: s.jobs.map((j) => j.id === job.id ? {
            ...j,
            signatureDataUrl,
            closeoutChecklist: { ...j.closeoutChecklist, signature: true },
          } : j) }));
          setSignatureOpen(false);
          toast.success("Customer signature saved");
        }}
      />

      <EditJobSheet
        open={editOpen}
        onOpenChange={setEditOpen}
        job={job}
        isOwner={isOwner}
        onSave={(patch) => {
          set((s) => ({ ...s, jobs: s.jobs.map((j) => j.id === job.id ? { ...j, ...patch } : j) }));
          setEditOpen(false);
          toast.success("Job updated");
        }}
        onDelete={() => {
          set((s) => ({ ...s, jobs: s.jobs.filter((j) => j.id !== job.id) }));
          toast.success(`${job.code} deleted`);
          navigate({ to: "/jobs" });
        }}
      />
    </div>
  );
}

function SignatureDialog({
  open,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (signature: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [hasInk, setHasInk] = useState(false);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  }, [open]);

  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height,
    };
  }

  function clear() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setHasInk(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Customer signature</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Ask the customer to sign below using a finger, stylus, or mouse.</p>
        <canvas
          ref={canvasRef}
          width={700}
          height={220}
          className="w-full h-40 rounded-md border bg-white touch-none"
          onPointerDown={(event) => {
            const canvas = canvasRef.current;
            const context = canvas?.getContext("2d");
            if (!canvas || !context) return;
            canvas.setPointerCapture(event.pointerId);
            const p = point(event);
            context.beginPath();
            context.moveTo(p.x, p.y);
            context.lineWidth = 3;
            context.lineCap = "round";
            context.strokeStyle = "#111827";
            drawing.current = true;
          }}
          onPointerMove={(event) => {
            if (!drawing.current) return;
            const context = canvasRef.current?.getContext("2d");
            if (!context) return;
            const p = point(event);
            context.lineTo(p.x, p.y);
            context.stroke();
            setHasInk(true);
          }}
          onPointerUp={() => { drawing.current = false; }}
          onPointerCancel={() => { drawing.current = false; }}
        />
        <DialogFooter className="flex-row justify-between">
          <Button type="button" variant="outline" onClick={clear}>Clear</Button>
          <Button
            type="button"
            disabled={!hasInk}
            onClick={() => {
              const canvas = canvasRef.current;
              if (!canvas || !hasInk) return toast.error("Capture the signature before saving.");
              onSave(canvas.toDataURL("image/png"));
            }}
          >Save signature</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditJobSheet({
  open, onOpenChange, job, isOwner, onSave, onDelete,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  job: Job;
  isOwner: boolean;
  onSave: (patch: Partial<Job>) => void;
  onDelete: () => void;
}) {
  const { state } = useStore();
  const [customerId, setCustomerId] = useState(job.customerId);
  const [productId, setProductId] = useState(job.productId);
  const [address, setAddress] = useState(job.address);
  const [city, setCity] = useState(job.city);
  const [scope, setScope] = useState(job.scope);
  const [thickness, setThickness] = useState(job.targetThicknessIn);
  const [sqft, setSqft] = useState(Math.round(job.targetBoardFeet / Math.max(1, job.targetThicknessIn)));
  const [price, setPrice] = useState(job.quotedPrice);
  const [when, setWhen] = useState(new Date(job.scheduledFor).toISOString().slice(0, 10));
  const [status, setStatus] = useState<Job["status"]>(job.status);
  const [crewLead, setCrewLead] = useState(job.crewIds[0] ?? "");
  const [notes, setNotes] = useState(job.notes ?? "");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader><SheetTitle>Edit {job.code}</SheetTitle></SheetHeader>
        <div className="grid gap-3 p-4">
          <EField label="Customer">
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{state.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </EField>
          <EField label="Job site address"><Input value={address} onChange={(e) => setAddress(e.target.value)} /></EField>
          <EField label="City / State"><Input value={city} onChange={(e) => setCity(e.target.value)} /></EField>
          <EField label="Scope"><Input value={scope} onChange={(e) => setScope(e.target.value)} /></EField>
          <EField label="Foam product">
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{state.products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </EField>
          <div className="grid grid-cols-3 gap-2">
            <EField label="Thickness (in)"><Input type="number" value={thickness} onChange={(e) => setThickness(+e.target.value)} /></EField>
            <EField label="Area (sqft)"><Input type="number" value={sqft} onChange={(e) => setSqft(+e.target.value)} /></EField>
            {isOwner && <EField label="Quote ($)"><Input type="number" value={price} onChange={(e) => setPrice(+e.target.value)} /></EField>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <EField label="Scheduled"><Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} /></EField>
            <EField label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as Job["status"])}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="in_progress">In progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="needs_attention">Needs attention</SelectItem>
                </SelectContent>
              </Select>
            </EField>
          </div>
          <EField label="Crew lead">
            <Select value={crewLead} onValueChange={setCrewLead}>
              <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
              <SelectContent>{state.crew.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </EField>
          <EField label="Notes"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} /></EField>
        </div>
        <SheetFooter className="flex-col gap-2 sm:flex-col">
          <Button
            className="w-full gradient-primary text-primary-foreground font-bold"
            onClick={() => onSave({
              customerId, productId, address, city, scope,
              targetThicknessIn: thickness,
              targetBoardFeet: sqft * thickness,
              quotedPrice: isOwner ? price : job.quotedPrice,
              scheduledFor: new Date(when).toISOString(),
              status,
              crewIds: crewLead ? [crewLead] : [],
              notes,
            })}
          >Save changes</Button>
          {isOwner && (
            <Button
              variant="outline"
              className="w-full text-destructive hover:text-destructive"
              onClick={() => { if (confirm(`Delete ${job.code}? This cannot be undone.`)) onDelete(); }}
            >
              <Trash2 className="h-4 w-4" /> Delete job
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function EField({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}


function Mini({ label, value, tone }: { label: string; value: string; tone?: "primary" }) {
  return (
    <div className="rounded-lg bg-surface-2 border border-border/50 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-base font-bold mt-0.5 ${tone === "primary" ? "text-primary" : ""}`}>{value}</div>
    </div>
  );
}
