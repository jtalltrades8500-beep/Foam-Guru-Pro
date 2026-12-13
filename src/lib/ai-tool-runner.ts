// Client-side executor for AI tools. Runs against the local Zustand-style
// store so demo mutations persist to localStorage and reflect immediately in
// every route.
import type { AppState, Employee } from "./store";
import type { Job, Customer, CrewMember, MaterialLot, Estimate } from "./seed";
import { searchCatalog, catalogKey } from "./foam-catalog";
import { lookupFoamSpecs } from "./foam-specs.functions";




type SetState = (updater: (s: AppState) => AppState) => void;

function findCustomer(state: AppState, query: string) {
  const q = query.toLowerCase().trim();
  return state.customers.filter((c) =>
    c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q),
  );
}

function findCrew(state: AppState, query: string) {
  const q = query.toLowerCase().trim();
  return state.crew.filter((c) => c.name.toLowerCase().includes(q));
}

function nextJobCode(jobs: Job[]) {
  const max = jobs.reduce((acc, j) => {
    const m = j.code.match(/(\d+)$/);
    const n = m ? parseInt(m[1], 10) : 0;
    return n > acc ? n : acc;
  }, 1000);
  return `JOB-${max + 1}`;
}

// Parse a scheduledFor string tolerantly. The LLM sometimes returns
// non-ISO strings like "next Tuesday 8am" or "2026-07-21 08:00". Fall back
// to a best-effort parse, then to tomorrow 8am so the job still lands on
// a real day in the calendar instead of "Invalid Date".
function parseScheduled(raw: unknown): string {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (s) {
    const d = new Date(s);
    if (!isNaN(d.getTime())) return d.toISOString();
    // Try loosening "2026-07-21 08:00" → "2026-07-21T08:00"
    const loose = new Date(s.replace(" ", "T"));
    if (!isNaN(loose.getTime())) return loose.toISOString();
  }
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 1);
  fallback.setHours(8, 0, 0, 0);
  return fallback.toISOString();
}


export type ToolResult =
  | { ok: true; message: string; data?: unknown }
  | { ok: false; needsClarification: string; suggestions?: string[] };

export async function runTool(
  name: string,
  args: Record<string, unknown>,
  state: AppState,
  set: SetState,
): Promise<ToolResult> {
  switch (name) {
    case "prepare_job":
      return {
        ok: true,
        message: "Everything is ready. Confirm to log this job.",
        data: args,
      };

    case "search_foam_brands": {
      const results = searchCatalog(String(args.query ?? ""), 12);
      return {
        ok: true,
        message: `${results.length} match${results.length === 1 ? "" : "es"}.`,
        data: results.map((r) => ({ brand: r.brand, product: r.product, type: r.type })),
      };
    }

    case "lookup_foam_specs": {
      const brand = String(args.brand ?? "").trim();
      const product = String(args.product ?? "").trim();
      if (!brand || !product) return { ok: false, needsClarification: "Need brand and product." };
      const key = catalogKey(brand, product);
      const cached = (state as any).foamSpecs?.[key];
      if (cached) return { ok: true, message: `Cached spec sheet for ${product}.`, data: cached };
      try {
        const spec = await lookupFoamSpecs({ data: { brand, product } });
        set((s) => {
          const map = { ...((s as any).foamSpecs ?? {}) };
          map[key] = spec;
          return { ...s, foamSpecs: map } as typeof s;
        });
        return { ok: true, message: `Fetched spec sheet for ${product}.`, data: spec };
      } catch (e) {
        return { ok: false, needsClarification: `Spec lookup failed: ${(e as Error).message}` };
      }
    }



    case "find_customer": {
      const matches = findCustomer(state, String(args.query ?? ""));
      return {
        ok: true,
        message: matches.length
          ? `Found ${matches.length} customer${matches.length === 1 ? "" : "s"}.`
          : "No matches.",
        data: matches.map((c) => ({ id: c.id, name: c.name, address: c.address })),
      };
    }

    case "find_crew": {
      const matches = findCrew(state, String(args.query ?? ""));
      return {
        ok: true,
        message: matches.length
          ? `Found ${matches.length} crew.`
          : "No matches.",
        data: matches.map((c) => ({ id: c.id, name: c.name, role: c.role })),
      };
    }

    case "list_jobs": {
      const days = typeof args.days === "number" ? args.days : 14;
      const now = Date.now();
      const cutoff = now + days * 86400_000;
      const status = args.status as string | undefined;
      const jobs = state.jobs
        .filter((j) => {
          const t = new Date(j.scheduledFor).getTime();
          return t >= now - 7 * 86400_000 && t <= cutoff && (!status || j.status === status);
        })
        .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime())
        .slice(0, 20)
        .map((j) => {
          const cust = state.customers.find((c) => c.id === j.customerId);
          return {
            code: j.code,
            customer: cust?.name,
            scheduledFor: j.scheduledFor,
            status: j.status,
            scope: j.scope,
          };
        });
      return { ok: true, message: `Returning ${jobs.length} jobs.`, data: jobs };
    }

    case "create_customer": {
      const name = String(args.name ?? "").trim();
      if (!name) {
        return { ok: false, needsClarification: "Need a customer name." };
      }
      const existing = findCustomer(state, name);
      if (existing.length === 1 && existing[0].name.toLowerCase() === name.toLowerCase()) {
        return { ok: true, message: `Customer "${existing[0].name}" already exists.`, data: existing[0] };
      }
      const customer: Customer = {
        id: `c-${Date.now()}`,
        name,
        type: (args.type as Customer["type"]) ?? "residential",
        phone: String(args.phone ?? ""),
        email: String(args.email ?? ""),
        address: String(args.address ?? ""),
        balance: 0,
        notes: args.notes ? String(args.notes) : undefined,
      };
      set((s) => ({ ...s, customers: [customer, ...s.customers] }));
      return { ok: true, message: `Added customer ${customer.name}.`, data: customer };
    }

    case "create_job": {
      const customerName = String(args.customerName ?? "").trim();
      if (!customerName) {
        return { ok: false, needsClarification: "Need a customer name for the job." };
      }
      const matches = findCustomer(state, customerName);
      let customer: Customer;
      if (matches.length === 1) {
        customer = matches[0];
      } else if (matches.length > 1) {
        const exact = matches.find((m) => m.name.toLowerCase() === customerName.toLowerCase());
        if (exact) {
          customer = exact;
        } else {
          return {
            ok: false,
            needsClarification: `Multiple customers match "${customerName}": ${matches.map((m) => m.name).join(", ")}. Ask which one.`,
          };
        }
      } else {
        // Auto-create the customer inline so voice-driven job creation works
        // without a separate "add customer first" step.
        customer = {
          id: `c-${Date.now()}`,
          name: customerName,
          type: (args.customerType as Customer["type"]) ?? "residential",
          phone: String(args.customerPhone ?? ""),
          email: String(args.customerEmail ?? ""),
          address: String(args.address ? `${args.address}${args.city ? ", " + args.city : ""}` : args.city ?? ""),
          balance: 0,
        };
        set((s) => ({ ...s, customers: [customer, ...s.customers] }));
      }

      const foamType = (args.foamType === "open-cell" ? "open-cell" : "closed-cell") as "open-cell" | "closed-cell";
      const product = state.products.find((p) => p.type === foamType) ?? state.products[0];
      const scheduledFor = parseScheduled(args.scheduledFor);
      const thicknessIn = typeof args.thicknessIn === "number" ? args.thicknessIn : 2;
      const squareFeet = typeof args.squareFeet === "number" ? args.squareFeet : 1000;
      const targetBoardFeet = Math.round(squareFeet * thicknessIn);
      const rate = foamType === "closed-cell" ? 1.8 : 1.05;
      const quotedPrice = Math.round(targetBoardFeet * rate);

      const crewIds: string[] = [];
      if (args.crewLeadName) {
        const crew = findCrew(state, String(args.crewLeadName))[0];
        if (crew) crewIds.push(crew.id);
      }

      const code = nextJobCode(state.jobs);
      const custAddrParts = customer.address.split(",");
      const newJob: Job = {
        id: `j-${Date.now()}`,
        code,
        customerId: customer.id,
        address: String(args.address ?? custAddrParts[0] ?? ""),
        city: String(args.city ?? (custAddrParts.slice(1).join(",").trim() || "Lafayette, LA")),
        scope: String(args.scope ?? `${squareFeet} sqft @ ${thicknessIn}" ${foamType === "closed-cell" ? "CC" : "OC"}`),
        foamType,
        targetThicknessIn: thicknessIn,
        targetBoardFeet,
        quotedPrice,
        status: "scheduled",
        scheduledFor,
        crewIds,
        productId: product?.id ?? "",
        notes: args.notes ? String(args.notes) : undefined,
      };

      set((s) => ({ ...s, jobs: [newJob, ...s.jobs] }));

      return {
        ok: true,
        message: `Created ${code} for ${customer.name} on ${new Date(scheduledFor).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}.`,
        data: { code, customer: customer.name, scheduledFor, quotedPrice },
      };
    }


    case "schedule_job": {
      const code = String(args.jobCode ?? "").toUpperCase();
      const job = state.jobs.find(
        (j) => j.code.toUpperCase() === code || j.id.toUpperCase() === code,
      );
      if (!job) {
        return {
          ok: false,
          needsClarification: `No job matches "${code}". Ask the user for the correct job code.`,
        };
      }

      const patch: Partial<Job> = {};
      if (args.scheduledFor) patch.scheduledFor = String(args.scheduledFor);
      if (args.status) patch.status = args.status as Job["status"];
      if (args.notes) patch.notes = String(args.notes);
      if (args.crewLeadName) {
        const crew = findCrew(state, String(args.crewLeadName))[0];
        if (crew) patch.crewIds = [crew.id, ...(job.crewIds.filter((id) => id !== crew.id))];
      }

      set((s) => ({
        ...s,
        jobs: s.jobs.map((j) => (j.id === job.id ? { ...j, ...patch } : j)),
      }));

      const changes = Object.keys(patch);
      return {
        ok: true,
        message: `Updated ${job.code}${changes.length ? ` — changed ${changes.join(", ")}` : ""}.`,
        data: { code: job.code, ...patch },
      };
    }

    case "add_employee": {
      const name = String(args.name ?? "").trim();
      if (!name) return { ok: false, needsClarification: "Need a name for the employee." };
      const emp: Employee = {
        id: `emp-${Date.now()}`,
        name,
        role: (args.role as Employee["role"]) ?? "Sprayer",
        phone: args.phone ? String(args.phone) : undefined,
        email: args.email ? String(args.email) : undefined,
        active: true,
        payType: (args.payType as Employee["payType"]) ?? "hourly",
        hourlyRate: typeof args.hourlyRate === "number" ? args.hourlyRate : undefined,
        annualSalary: typeof args.annualSalary === "number" ? args.annualSalary : undefined,
        dailyRate: typeof args.dailyRate === "number" ? args.dailyRate : undefined,
        perSetRate: typeof args.perSetRate === "number" ? args.perSetRate : undefined,
        notes: args.notes ? String(args.notes) : undefined,
      };
      set((s) => ({ ...s, employees: [emp, ...s.employees] }));
      return { ok: true, message: `Added ${emp.name} to the roster.`, data: emp };
    }

    case "add_crew_member": {
      const name = String(args.name ?? "").trim();
      if (!name) return { ok: false, needsClarification: "Need a name for the crew member." };
      const crew: CrewMember = {
        id: `u-${Date.now()}`,
        name,
        role: (args.role as CrewMember["role"]) ?? "Sprayer",
        certs: Array.isArray(args.certs) ? (args.certs as string[]) : [],
        active: true,
        triggerHoursYtd: 0,
        avgYieldPct: 0,
        qualityScore: 0,
        callbacks: 0,
      };
      set((s) => ({ ...s, crew: [crew, ...s.crew] }));
      return { ok: true, message: `Added ${crew.name} to the field crew.`, data: crew };
    }

    case "update_customer": {
      const q = String(args.customerName ?? "").trim();
      const matches = findCustomer(state, q);
      if (matches.length === 0) return { ok: false, needsClarification: `No customer matches "${q}".` };
      if (matches.length > 1) {
        const exact = matches.find((m) => m.name.toLowerCase() === q.toLowerCase());
        if (!exact) return { ok: false, needsClarification: `Multiple customers match "${q}": ${matches.map((m) => m.name).join(", ")}.` };
        matches.splice(0, matches.length, exact);
      }
      const cust = matches[0];
      const patch: Partial<Customer> = {};
      if (args.phone) patch.phone = String(args.phone);
      if (args.email) patch.email = String(args.email);
      if (args.address) patch.address = String(args.address);
      if (args.notes) patch.notes = String(args.notes);
      set((s) => ({ ...s, customers: s.customers.map((c) => (c.id === cust.id ? { ...c, ...patch } : c)) }));
      return { ok: true, message: `Updated ${cust.name}.`, data: { id: cust.id, ...patch } };
    }

    case "log_material_receipt": {
      const q = String(args.productName ?? "").toLowerCase();
      const product = state.products.find((p) => p.name.toLowerCase().includes(q));
      if (!product) return { ok: false, needsClarification: `No product matches "${args.productName}".` };
      const gallons = typeof args.gallons === "number" ? args.gallons : 110;
      const lot: MaterialLot = {
        id: `m-${Date.now()}`,
        productId: product.id,
        lotNumber: String(args.lotNumber ?? `LOT-${Date.now()}`),
        received: new Date().toISOString(),
        gallonsRemaining: gallons,
        gallonsTotal: gallons,
        reorderLevel: Math.round(gallons * 0.2),
        costPerGallon: typeof args.costPerGallon === "number" ? args.costPerGallon : product.costPerSet / 110,
      };
      set((s) => ({ ...s, materials: [lot, ...s.materials] }));
      return { ok: true, message: `Logged ${gallons} gal of ${product.name} (lot ${lot.lotNumber}).`, data: lot };
    }

    case "save_estimate": {
      const custName = String(args.customerName ?? "").trim();
      const matches = findCustomer(state, custName);
      let customer: Customer;
      if (matches.length >= 1) {
        customer = matches[0];
      } else {
        customer = {
          id: `c-${Date.now()}`, name: custName, type: "residential",
          phone: "", email: "", address: "", balance: 0,
        };
        set((s) => ({ ...s, customers: [customer, ...s.customers] }));
      }
      const foamType = args.foamType === "open-cell" ? "open-cell" : "closed-cell";
      const product = state.products.find((p) => p.type === foamType) ?? state.products[0];
      const areas = (args.areas as { name: string; lengthFt: number; widthFt: number; thicknessIn: number }[]) ?? [];
      const totalBf = areas.reduce((a, x) => a + x.lengthFt * x.widthFt * x.thicknessIn, 0);
      const laborRate = typeof args.laborRatePerBf === "number" ? args.laborRatePerBf : 0.35;
      const overheadPct = typeof args.overheadPct === "number" ? args.overheadPct : 10;
      const marginPct = typeof args.marginPct === "number" ? args.marginPct : 25;
      const taxPct = typeof args.taxPct === "number" ? args.taxPct : 9.45;
      const material = (totalBf / (product?.theoreticalBfPerSet ?? 4000)) * (product?.costPerSet ?? 1450);
      const labor = totalBf * laborRate;
      const overhead = (material + labor) * (overheadPct / 100);
      const subtotal = material + labor + overhead;
      const withMargin = subtotal / (1 - marginPct / 100);
      const total = Math.round(withMargin * (1 + taxPct / 100));
      const code = `EST-${(state.estimates.length + 1001).toString()}`;
      const estimate: Estimate = {
        id: `e-${Date.now()}`, code, customerId: customer.id,
        createdAt: new Date().toISOString(), status: "draft", areas,
        productId: product?.id ?? "", laborRatePerBf: laborRate,
        overheadPct, marginPct, taxPct, total,
      };
      set((s) => ({ ...s, estimates: [estimate, ...s.estimates] }));
      return { ok: true, message: `Saved ${code} for ${customer.name} — total ${total.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })}.`, data: estimate };
    }

    case "update_company_profile": {
      const patch: Record<string, unknown> = {};
      for (const k of ["legalName", "dba", "street", "city", "state", "zip", "phone", "email", "website", "ein", "licenseNumber", "insuranceCarrier", "insurancePolicy"]) {
        if (args[k]) patch[k] = args[k];
      }
      set((s) => ({ ...s, company: { ...s.company, ...patch } }));
      return { ok: true, message: `Company profile updated.`, data: patch };
    }

    case "print_report": {
      const kind = String(args.kind ?? "");
      let url = "";
      if (kind === "work_order") {
        const code = String(args.jobCode ?? "").toUpperCase();
        const job = state.jobs.find((j) => j.code.toUpperCase() === code);
        if (!job) return { ok: false, needsClarification: `No job matches "${code}".` };
        url = `/print/work-order/${encodeURIComponent(job.code)}`;
      } else if (kind === "estimate") {
        const code = String(args.estimateCode ?? "").toUpperCase();
        const est = state.estimates.find((e) => e.code.toUpperCase() === code);
        if (!est) return { ok: false, needsClarification: `No estimate matches "${code}".` };
        url = `/print/estimate/${encodeURIComponent(est.code)}`;
      } else if (kind === "usage") {
        const days = typeof args.days === "number" ? args.days : 30;
        url = `/print/usage?days=${days}`;
      } else if (kind === "schedule") {
        const days = typeof args.days === "number" ? args.days : 14;
        url = `/print/schedule?days=${days}`;
      } else {
        return { ok: false, needsClarification: `Unknown report kind "${kind}".` };
      }
      if (typeof window !== "undefined") window.open(url, "_blank", "noopener");
      return { ok: true, message: `Opened printable ${kind.replace("_", " ")}.`, data: { url } };
    }

    default:
      return { ok: false, needsClarification: `Unknown tool "${name}".` };
  }
}
