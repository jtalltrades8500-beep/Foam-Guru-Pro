import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { AlertTriangle, Database } from "lucide-react";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — Foam Guru" }] }),
  component: () => (<OwnerOnly><SettingsPage /></OwnerOnly>),
});

function SettingsPage() {
  const { state, set, loadDemoData, syncStatus } = useStore();
  const s = state.settings;
  const canLoadDemo = syncStatus === "synced" && !state.jobs.length && !state.customers.length && !state.crew.length && !state.materials.length && !state.estimates.length && !state.sessions.length;

  function loadSamples() {
    if (!canLoadDemo) {
      toast.error("Sample data can only be loaded into an empty workspace.");
      return;
    }
    if (!window.confirm("Add example jobs, customers, crew, materials, and estimates to this empty workspace? Existing records will not be overwritten.")) return;
    if (loadDemoData()) toast.success("Sample data loaded");
    else toast.error("Workspace changed before sample data could be loaded. Try again.");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings"
        subtitle="Company, thresholds, notifications, billing."
        actions={<Button size="sm" variant="outline" disabled={!canLoadDemo} onClick={loadSamples}>
          <Database className="h-4 w-4" /> Load sample data
        </Button>}
      />

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3">Company profile</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div><Label className="text-xs">Company name</Label><Input value={state.companyName} onChange={(e) => set((st) => ({ ...st, companyName: e.target.value }))} /></div>
          <div><Label className="text-xs">HQ city</Label><Input value={state.company.city ?? ""} placeholder="City, State" onChange={(e) => set((st) => ({ ...st, company: { ...st.company, city: e.target.value } }))} /></div>
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3">Readiness thresholds</h3>
        <div className="grid gap-5 md:grid-cols-3">
          <Threshold label="Dew-point spread (°F)" value={s.thresholds.dewPointSpreadF} min={3} max={15} step={1}
            onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, thresholds: { ...st.settings.thresholds, dewPointSpreadF: v } } }))} />
          <Threshold label="Pressure delta (psi)" value={s.thresholds.pressureDeltaPsi} min={50} max={400} step={10}
            onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, thresholds: { ...st.settings.thresholds, pressureDeltaPsi: v } } }))} />
          <Threshold label="Hose temp delta (°F)" value={s.thresholds.hoseDeltaF} min={2} max={20} step={1}
            onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, thresholds: { ...st.settings.thresholds, hoseDeltaF: v } } }))} />
        </div>
        <div className="mt-4 p-3 rounded-lg bg-caution/10 border border-caution/30 text-xs flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-caution mt-0.5 shrink-0" />
          Manufacturer TDS/SDS requirements override any app-level threshold. Use these values only as your team's operational floor.
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3">Notifications</h3>
        <div className="space-y-3">
          <Toggle label="Low material alerts" checked={s.notifications.lowMaterial} onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, notifications: { ...st.settings.notifications, lowMaterial: v } } }))} />
          <Toggle label="Readiness failure alerts" checked={s.notifications.readinessFail} onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, notifications: { ...st.settings.notifications, readinessFail: v } } }))} />
          <Toggle label="Estimate follow-up reminders" checked={s.notifications.estimateFollowup} onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, notifications: { ...st.settings.notifications, estimateFollowup: v } } }))} />
          <Toggle label="Crew job SMS reminders (4 PM CST / 5 PM CDT, day before)" checked={s.notifications.crewJobReminder !== false} onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, notifications: { ...st.settings.notifications, crewJobReminder: v } } }))} />
          <Toggle label="Production discrepancy alerts (10% variance)" checked={s.notifications.productionVariance !== false} onChange={(v) => set((st) => ({ ...st, settings: { ...st.settings, notifications: { ...st.settings.notifications, productionVariance: v } } }))} />
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-3">Foam products</h3>
        <div className="grid gap-2">
          {state.products.map((p) => (
            <div key={p.id} className="p-3 rounded-lg bg-surface-2 border border-border/50 text-sm">
              <div className="flex items-center justify-between">
                <div><div className="font-semibold">{p.name}</div><div className="text-xs text-muted-foreground">{p.manufacturer} · {p.type}</div></div>
                <div className="text-xs text-muted-foreground text-right">
                  Substrate ≥ {p.substrateMinF}°F<br />Hose {p.hoseTempF[0]}–{p.hoseTempF[1]}°F
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 border-border/50">
        <h3 className="font-bold mb-1">Subscription</h3>
        <div className="text-sm text-muted-foreground mb-3">Demo workspace — billing not connected.</div>
        <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
          <div>
            <div className="font-bold">Foam Guru Pro</div>
            <div className="text-xs text-muted-foreground">Unlimited jobs, crew, and field devices</div>
          </div>
          <Button variant="outline" size="sm" onClick={() => toast("Billing not available in demo")}>Manage plan</Button>
        </div>
      </Card>
    </div>
  );
}

function Threshold({ label, value, onChange, min, max, step }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="flex items-center gap-3">
        <Slider value={[value]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v)} />
        <div className="w-14 text-right font-bold">{value}</div>
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-surface-2 border border-border/50">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
