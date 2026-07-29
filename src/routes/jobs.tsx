import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetFooter } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, MapPin } from "lucide-react";
import { fmtMoney } from "@/lib/calc";
import { toast } from "sonner";
import type { Job, Customer } from "@/lib/seed";

export const Route = createFileRoute("/jobs")({
  head: () => ({ meta: [{ title: "Jobs — Foam Guru" }, { name: "description", content: "Track scheduled, in-progress, and completed spray foam jobs." }] }),
  component: JobsPage,
});

function JobsPage() {
  const { state, set } = useStore();
  const isOwner = state.role === "owner" || state.role === "super_admin";
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"all" | Job["status"]>("all");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    return state.jobs
      .filter((j) => (tab === "all" ? true : j.status === tab))
      .filter((j) => {
        if (!q) return true;
        const c = state.customers.find((c) => c.id === j.customerId);
        const hay = `${j.code} ${j.address} ${j.city} ${c?.name ?? ""} ${j.scope}`.toLowerCase();
        return hay.includes(q.toLowerCase());
      })
      .sort((a, b) => +new Date(b.scheduledFor) - +new Date(a.scheduledFor));
  }, [state.jobs, state.customers, q, tab]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Jobs"
        subtitle="Search, filter, and drill into any job."
        actions={
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button size="sm" className="gradient-primary text-primary-foreground font-bold"><Plus className="h-4 w-4" /> New Job</Button>
            </SheetTrigger>
            <NewJobSheet
              onCreate={(j, newCustomer) => {
                set((s) => ({
                  ...s,
                  customers: newCustomer ? [newCustomer, ...s.customers] : s.customers,
                  jobs: [j, ...s.jobs],
                }));
                setOpen(false);
                toast.success(`${j.code} created`);
              }}
            />
          </Sheet>
        }
      />

      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by code, customer, address..." className="pl-9" />
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
            <TabsTrigger value="in_progress">In progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="needs_attention">Attention</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((j) => {
          const c = state.customers.find((c) => c.id === j.customerId);
          const p = state.products.find((p) => p.id === j.productId);
          return (
            <Link key={j.id} to="/jobs/$jobId" params={{ jobId: j.id }}>
              <Card className="p-4 border-border/50 hover:border-primary/40 transition-colors h-full">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">{j.code}</div>
                    <div className="font-bold truncate">{c?.name}</div>
                  </div>
                  <StatusBadge status={j.status} />
                </div>
                <div className="mt-2 text-xs text-muted-foreground truncate flex items-center gap-1"><MapPin className="h-3 w-3" />{j.address}, {j.city}</div>
                <div className="mt-3 text-sm">{j.scope}</div>
                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{p?.name}</span>
                  {isOwner && <span className="font-bold">{fmtMoney(j.quotedPrice)}</span>}
                </div>
                <div className="mt-2 text-[11px] text-muted-foreground">
                  {new Date(j.scheduledFor).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                </div>
              </Card>
            </Link>
          );
        })}
        {filtered.length === 0 && (
          <Card className="p-8 text-center col-span-full text-muted-foreground text-sm">No jobs match your filters.</Card>
        )}
      </div>
    </div>
  );
}


function NewJobSheet({ onCreate }: { onCreate: (j: Job, newCustomer?: Customer) => void }) {
  const { state } = useStore();
  const hasCustomers = state.customers.length > 0;
  const [mode, setMode] = useState<"new" | "existing">(hasCustomers ? "existing" : "new");
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const [productId, setProductId] = useState(state.products[0]?.id ?? "");

  // New customer fields
  const [custName, setCustName] = useState("");
  const [custType, setCustType] = useState<"residential" | "commercial">("residential");
  const [custPhone, setCustPhone] = useState("");
  const [custEmail, setCustEmail] = useState("");

  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Lafayette, LA");
  const [scope, setScope] = useState("");
  const [thickness, setThickness] = useState(2);
  const [sqft, setSqft] = useState(1000);
  const [price, setPrice] = useState(4000);
  const [when, setWhen] = useState(new Date().toISOString().slice(0, 10));

  return (
    <SheetContent className="sm:max-w-lg overflow-y-auto">
      <SheetHeader><SheetTitle>New Job</SheetTitle></SheetHeader>
      <div className="grid gap-3 p-4">
        <Tabs value={mode} onValueChange={(v) => setMode(v as "new" | "existing")}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="new">New customer</TabsTrigger>
            <TabsTrigger value="existing" disabled={!hasCustomers}>Existing</TabsTrigger>
          </TabsList>
        </Tabs>

        {mode === "existing" ? (
          <Field label="Customer">
            <Select value={customerId} onValueChange={setCustomerId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{state.customers.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
        ) : (
          <div className="grid gap-3 rounded-md border border-border/60 p-3">
            <div className="text-xs font-semibold uppercase text-muted-foreground">Customer info</div>
            <Field label="Name"><Input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="John Doe / ABC Contracting" /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Type">
                <Select value={custType} onValueChange={(v) => setCustType(v as "residential" | "commercial")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="residential">Residential</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Phone"><Input value={custPhone} onChange={(e) => setCustPhone(e.target.value)} placeholder="(337) 555-0100" /></Field>
            </div>
            <Field label="Email"><Input value={custEmail} onChange={(e) => setCustEmail(e.target.value)} placeholder="name@email.com" /></Field>
          </div>
        )}

        <Field label="Job site address"><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="1234 Bayou Vista Dr" /></Field>
        <Field label="City / State"><Input value={city} onChange={(e) => setCity(e.target.value)} /></Field>
        <Field label="Scope"><Input value={scope} onChange={(e) => setScope(e.target.value)} placeholder="Roof deck 2,400 sqft @ 2&quot; CC" /></Field>
        <Field label="Foam product">
          <Select value={productId} onValueChange={setProductId}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{state.products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Thickness (in)"><Input type="number" value={thickness} onChange={(e) => setThickness(+e.target.value)} /></Field>
          <Field label="Area (sqft)"><Input type="number" value={sqft} onChange={(e) => setSqft(+e.target.value)} /></Field>
          <Field label="Quote ($)"><Input type="number" value={price} onChange={(e) => setPrice(+e.target.value)} /></Field>
        </div>
        <Field label="Scheduled date"><Input type="date" value={when} onChange={(e) => setWhen(e.target.value)} /></Field>
      </div>
      <SheetFooter>
        <Button
          className="w-full gradient-primary text-primary-foreground font-bold"
          onClick={() => {
            let cid = customerId;
            let newCustomer: Customer | undefined;
            if (mode === "new") {
              if (!custName.trim()) { toast.error("Enter customer name"); return; }
              newCustomer = {
                id: `c-${Date.now()}`,
                name: custName.trim(),
                type: custType,
                phone: custPhone,
                email: custEmail,
                address: address || "",
                balance: 0,
              };
              cid = newCustomer.id;
            } else if (!cid) {
              toast.error("Pick a customer"); return;
            }
            const product = state.products.find((p) => p.id === productId);
            onCreate({
              id: `j-${Date.now()}`,
              code: `JOB-${1050 + Math.floor(Math.random() * 900)}`,
              customerId: cid, productId, address, city,
              scope: scope || `${sqft} sqft @ ${thickness}"`,
              foamType: product?.type ?? "closed-cell",
              targetThicknessIn: thickness,
              targetBoardFeet: sqft * thickness,
              quotedPrice: price,
              status: "scheduled",
              scheduledFor: new Date(when).toISOString(),
              crewIds: [state.crew[0]?.id].filter(Boolean) as string[],
            }, newCustomer);
          }}
        >Create Job</Button>
      </SheetFooter>
    </SheetContent>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}
