import { createFileRoute } from "@tanstack/react-router";
import { OwnerOnly } from "@/components/owner-only";
import { useStore } from "@/lib/store";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { fmtMoney } from "@/lib/calc";
import { Search, Phone, Mail, MapPin } from "lucide-react";

export const Route = createFileRoute("/customers")({
  head: () => ({ meta: [{ title: "Customers — Foam Guru" }] }),
  component: () => (<OwnerOnly><CustomersPage /></OwnerOnly>),
});

function CustomersPage() {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(state.customers[0]?.id);
  const list = state.customers.filter((c) => `${c.name} ${c.address}`.toLowerCase().includes(q.toLowerCase()));
  const cust = state.customers.find((c) => c.id === sel);
  const jobs = state.jobs.filter((j) => j.customerId === sel);
  const ests = state.estimates.filter((e) => e.customerId === sel);

  return (
    <div className="space-y-5">
      <PageHeader title="Customers" subtitle="Contacts, balances, jobs, estimates." />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-3 border-border/50">
          <div className="relative mb-2">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers" className="pl-9" />
          </div>
          <div className="space-y-1 max-h-[70vh] overflow-y-auto">
            {list.map((c) => (
              <button key={c.id} onClick={() => setSel(c.id)} className={"w-full text-left p-3 rounded-lg transition-colors " + (sel === c.id ? "bg-primary/15 text-primary" : "hover:bg-accent/50")}>
                <div className="font-semibold truncate">{c.name}</div>
                <div className="text-xs text-muted-foreground truncate">{c.address}</div>
              </button>
            ))}
          </div>
        </Card>

        {cust && (
          <Card className="lg:col-span-2 p-5 border-border/50">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-xl font-black">{cust.name}</h2>
                <Badge variant="outline" className="mt-1 text-[10px]">{cust.type}</Badge>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-muted-foreground">Balance</div>
                <div className={"font-black text-lg " + (cust.balance > 0 ? "text-caution" : "text-ready")}>{fmtMoney(cust.balance)}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
              <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{cust.phone}</div>
              <div className="flex items-center gap-2 truncate"><Mail className="h-4 w-4 text-muted-foreground" />{cust.email}</div>
              <div className="flex items-center gap-2 truncate"><MapPin className="h-4 w-4 text-muted-foreground" />{cust.address}</div>
            </div>
            {cust.notes && <p className="mt-3 text-sm p-3 rounded-lg bg-surface-2 border border-border/50">{cust.notes}</p>}

            <h3 className="font-bold text-sm mt-5 mb-2">Jobs ({jobs.length})</h3>
            <div className="space-y-1.5">
              {jobs.map((j) => (
                <div key={j.id} className="flex items-center justify-between p-2 rounded-lg bg-surface-2 border border-border/50 text-sm">
                  <span className="truncate">{j.code} · {j.scope}</span>
                  <span className="font-bold shrink-0">{fmtMoney(j.quotedPrice)}</span>
                </div>
              ))}
              {jobs.length === 0 && <div className="text-xs text-muted-foreground">No jobs yet.</div>}
            </div>

            <h3 className="font-bold text-sm mt-5 mb-2">Estimates ({ests.length})</h3>
            <div className="space-y-1.5">
              {ests.map((e) => (
                <div key={e.id} className="flex items-center justify-between p-2 rounded-lg bg-surface-2 border border-border/50 text-sm">
                  <span>{e.code} · <Badge variant="outline" className="text-[10px]">{e.status}</Badge></span>
                  <span className="font-bold shrink-0">{fmtMoney(e.total)}</span>
                </div>
              ))}
              {ests.length === 0 && <div className="text-xs text-muted-foreground">No estimates yet.</div>}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
