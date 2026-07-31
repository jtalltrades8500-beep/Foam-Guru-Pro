import {
  BarChart3,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  HardHat,
  PackageCheck,
  ShieldCheck,
  TrendingUp,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const features: { title: string; text: string; icon: LucideIcon }[] = [
  {
    title: "Estimate to job handoff",
    text: "Turn accepted estimates into scheduled jobs with customer, crew, and material context intact.",
    icon: ClipboardList,
  },
  {
    title: "Field production tracking",
    text: "Track board feet, gallons, yield, rotations, and job status from the truck or office.",
    icon: HardHat,
  },
  {
    title: "Material control",
    text: "Watch lot inventory, reorder points, and usage before shortages slow the crew down.",
    icon: PackageCheck,
  },
  {
    title: "Profit visibility",
    text: "Compare revenue, actual cost, yield, and callbacks so owners can see margin early.",
    icon: TrendingUp,
  },
];

const workflow = ["Estimate", "Schedule", "Spray", "Track", "Report"];

export function PublicLanding() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="relative isolate min-h-[78svh] overflow-hidden border-b border-border/60">
        <div className="absolute inset-0 gradient-hero" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,oklch(0.88_0.19_128_/_0.20),transparent_30rem)]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,oklch(0.17_0.02_250)_0%,oklch(0.17_0.02_250_/_0.94)_42%,oklch(0.17_0.02_250_/_0.62)_100%)]" />

        <HeroBoard className="hidden lg:block absolute right-[-5rem] top-24 w-[46rem] rotate-[-2deg] opacity-90" />

        <div className="relative z-10 mx-auto flex min-h-[78svh] max-w-7xl flex-col px-4 py-5 md:px-6">
          <header className="flex items-center justify-between gap-4">
            <a href="/" className="flex items-center gap-3" aria-label="Foam Guru Pro home">
              <div className="grid h-10 w-10 place-items-center rounded-md gradient-primary shadow-glow">
                <ShieldCheck className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
              </div>
              <div>
                <div className="text-sm font-black tracking-wide leading-none">FOAM GURU PRO</div>
                <div className="mt-1 text-[11px] text-muted-foreground">Spray foam operations</div>
              </div>
            </a>
            <nav className="flex items-center gap-2">
              <a href="/auth" className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
                Sign in
              </a>
              <a href="mailto:jlejeune0604@gmail.com?subject=Foam%20Guru%20Pro%20Access" className="rounded-md gradient-primary px-3 py-2 text-sm font-bold text-primary-foreground shadow-glow">
                Request access
              </a>
            </nav>
          </header>

          <div className="flex flex-1 items-center py-12 md:py-16">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <CheckCircle2 className="h-3.5 w-3.5" /> Built for spray foam crews
              </div>
              <h1 className="mt-6 text-5xl font-black leading-[0.96] md:text-7xl">
                Foam Guru Pro
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground md:text-xl">
                Run estimates, jobs, crews, materials, profitability, and AI troubleshooting from one field-ready operations dashboard.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="mailto:jlejeune0604@gmail.com?subject=Foam%20Guru%20Pro%20Access" className="rounded-md gradient-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-glow">
                  Request access
                </a>
                <a href="/dashboard" className="rounded-md border border-border bg-background/45 px-5 py-3 text-sm font-semibold text-foreground hover:bg-accent/50">
                  Open dashboard
                </a>
              </div>
              <div className="mt-8 grid max-w-xl grid-cols-3 gap-3 text-xs text-muted-foreground sm:grid-cols-3">
                <Metric value="95%" label="Yield target" />
                <Metric value="Live" label="Job status" />
                <Metric value="A/B" label="Material tracking" />
              </div>
              <HeroBoard className="mt-10 lg:hidden" />
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-border/60 bg-background py-10">
        <div className="mx-auto grid max-w-7xl gap-3 px-4 md:grid-cols-5 md:px-6">
          {workflow.map((step, index) => (
            <div key={step} className="rounded-md border border-border/60 bg-surface p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-primary">0{index + 1}</div>
              <div className="mt-2 text-sm font-bold">{step}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-surface/40 py-14">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-black tracking-tight">One place for the work that gets missed between the quote and the invoice.</h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Foam Guru Pro keeps the operational details close to the job: schedule changes, crew assignment, material levels, yield, callbacks, and owner reporting.
            </p>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-md border border-border/60 bg-card p-5 shadow-elev">
                <div className="grid h-10 w-10 place-items-center rounded-md bg-primary/10 text-primary">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-border/60 bg-background py-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <h2 className="text-2xl font-black tracking-tight">Ready when the crew is.</h2>
            <p className="mt-2 text-sm text-muted-foreground">Give the office and field one shared view of the next spray job.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href="/auth" className="rounded-md border border-border px-5 py-3 text-sm font-semibold hover:bg-accent/50">
              Sign in
            </a>
            <a href="mailto:jlejeune0604@gmail.com?subject=Foam%20Guru%20Pro%20Access" className="rounded-md gradient-primary px-5 py-3 text-sm font-bold text-primary-foreground">
              Request access
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}

function Metric({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-md border border-border/60 bg-background/50 p-3">
      <div className="text-lg font-black text-foreground">{value}</div>
      <div className="mt-1 text-[11px] uppercase tracking-wider">{label}</div>
    </div>
  );
}

function HeroBoard({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-md border border-border/70 bg-background/80 p-4 shadow-elev backdrop-blur ${className}`} aria-hidden="true">
      <div className="flex items-center justify-between border-b border-border/60 pb-3">
        <div>
          <div className="text-xs font-bold text-foreground">Today&apos;s spray board</div>
          <div className="mt-1 text-[11px] text-muted-foreground">Bayou Spray Foam Solutions</div>
        </div>
        <div className="rounded-md bg-primary/15 px-2 py-1 text-[11px] font-bold text-primary">LIVE</div>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-3">
          <JobRow code="JOB-1047" title="Crawlspace encapsulation" status="In progress" pct="72%" />
          <JobRow code="JOB-1048" title="Shop roofline retrofit" status="Scheduled" pct="0%" />
          <JobRow code="EST-219" title="Barndominium quote" status="Follow-up" pct="45%" />
        </div>
        <div className="rounded-md border border-border/60 bg-surface p-3">
          <div className="flex items-center gap-2 text-xs font-bold">
            <BarChart3 className="h-4 w-4 text-secondary" /> Yield trend
          </div>
          <div className="mt-4 flex h-28 items-end gap-2">
            {[58, 76, 64, 88, 72, 96, 84].map((height, index) => (
              <div key={index} className="flex-1 rounded-t-sm bg-secondary/25">
                <div className="rounded-t-sm bg-secondary" style={{ height: `${height}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
            <div className="rounded-md bg-background/60 p-2"><Wrench className="mb-1 h-3.5 w-3.5 text-caution" />Rig ready</div>
            <div className="rounded-md bg-background/60 p-2"><BrainCircuit className="mb-1 h-3.5 w-3.5 text-primary" />AI support</div>
            <div className="rounded-md bg-background/60 p-2"><CalendarDays className="mb-1 h-3.5 w-3.5 text-secondary" />4 jobs</div>
            <div className="rounded-md bg-background/60 p-2"><PackageCheck className="mb-1 h-3.5 w-3.5 text-ready" />640 gal</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function JobRow({ code, title, status, pct }: { code: string; title: string; status: string; pct: string }) {
  return (
    <div className="rounded-md border border-border/60 bg-surface p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold text-primary">{code}</div>
          <div className="mt-1 truncate text-sm font-semibold">{title}</div>
        </div>
        <div className="shrink-0 rounded-md bg-background/60 px-2 py-1 text-[10px] text-muted-foreground">{status}</div>
      </div>
      <div className="mt-3 h-2 rounded-full bg-background">
        <div className="h-2 rounded-full gradient-primary" style={{ width: pct }} />
      </div>
    </div>
  );
}
