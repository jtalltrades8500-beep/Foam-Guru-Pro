import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  PRODUCTS, EQUIPMENT,
  type Customer, type CrewMember, type FoamProduct, type MaterialLot,
  type Equipment, type Job, type Estimate,
} from "./seed";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_FINANCIALS, financialsOf, type CompanyFinancials } from "./calc";
import { seedAcademy, type TrainingModule } from "./academy";
import type { ApprenticeRecord } from "./apprentice";





export type Role = "super_admin" | "owner" | "field" | "apprentice";

export type SessionLog = {
  id: string;
  jobId: string;
  startedAt: string;
  endedAt?: string;
  events: { at: string; kind: string; note: string }[];
  gallonsA: number;
  gallonsB: number;
  boardFeet: number;
  currentSprayerId?: string;
  rotationStartedAt?: string;
};

export type ChatMsg = { id: string; role: "user" | "assistant"; content: string; ts: string };

export type Employee = {
  id: string;
  name: string;
  role: "Owner" | "Sprayer" | "Helper" | "Foreman" | "Apprentice" | "Office" | "Other";
  phone?: string;
  email?: string;
  hireDate?: string;
  active: boolean;
  payType: "hourly" | "daily" | "salary";
  hourlyRate?: number;
  dailyRate?: number;
  overtimeRate?: number;
  annualSalary?: number;
  notes?: string;
};

export type CompanyProfile = {
  legalName: string;
  dba?: string;
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  ein?: string;
  licenseNumber?: string;
  insuranceCarrier?: string;
  insurancePolicy?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoUrl?: string;
};

export type AppState = {
  role: Role;
  actualRole: Role;
  companyName: string;
  company: CompanyProfile;
  bannerDismissed: boolean;
  jobs: Job[];
  customers: Customer[];
  crew: CrewMember[];
  employees: Employee[];
  products: FoamProduct[];
  materials: MaterialLot[];
  equipment: Equipment[];
  estimates: Estimate[];
  activeSession?: SessionLog;
  sessions: SessionLog[];
  chat: ChatMsg[];
  training: TrainingModule[];
  trainingProgress: Record<string, boolean>;
  apprenticeProgress: Record<string, ApprenticeRecord>;

  settings: {
    thresholds: { dewPointSpreadF: number; pressureDeltaPsi: number; hoseDeltaF: number };
    notifications: { lowMaterial: boolean; readinessFail: boolean; estimateFollowup: boolean };
    financials: CompanyFinancials;
  };

};

const KEY = "foamguru-state-v3";

const defaultState: AppState = {
  role: "field",
  actualRole: "field",
  companyName: "Bayou Spray Foam Solutions",
  company: { legalName: "Bayou Spray Foam Solutions" },
  bannerDismissed: false,
  jobs: [] as Job[],
  customers: [] as Customer[],
  crew: [] as CrewMember[],
  employees: [
    {
      id: "emp-boss-lejeune",
      name: "Josh Lejeune",
      role: "Owner",
      email: "jlejeune0604@gmail.com",
      active: true,
      payType: "salary",
      annualSalary: 0,
      notes: "Owner",
    },
    {
      id: "emp-jordan-tigano",
      name: "Jordan Tigano",
      role: "Sprayer",

      email: "jtalltrades8500@gmail.com",
      active: true,
      payType: "hourly",
      hourlyRate: 0,
      notes: "Super Admin / Crew Lead",
    },
  ] as Employee[],

  products: PRODUCTS,
  materials: [] as MaterialLot[],
  equipment: EQUIPMENT,

  estimates: [] as Estimate[],

  sessions: [],
  chat: [],
  training: seedAcademy(),
  trainingProgress: {},
  apprenticeProgress: {},
  settings: {
    thresholds: { dewPointSpreadF: 5, pressureDeltaPsi: 200, hoseDeltaF: 10 },
    notifications: { lowMaterial: true, readinessFail: true, estimateFollowup: true },
    financials: DEFAULT_FINANCIALS,
  },

};


function normalizeSettings(s?: Partial<AppState["settings"]> | null): AppState["settings"] {
  return {
    ...defaultState.settings,
    ...(s ?? {}),
    thresholds: { ...defaultState.settings.thresholds, ...(s?.thresholds ?? {}) },
    notifications: { ...defaultState.settings.notifications, ...(s?.notifications ?? {}) },
    financials: financialsOf(s?.financials),
  };
}

function load(): AppState {

  if (typeof window === "undefined") return defaultState;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    const merged: AppState = { ...defaultState, ...parsed };
    // Ensure the boss is present in the employee roster even for existing sessions
    if (!merged.employees.some((e) => e.email?.toLowerCase() === "jlejeune0604@gmail.com")) {
      merged.employees = [defaultState.employees[0], ...merged.employees];
    } else {
      merged.employees = merged.employees.map((e) =>
        e.email?.toLowerCase() === "jlejeune0604@gmail.com"
          ? { ...e, name: "Josh Lejeune", role: "Owner", notes: e.notes === "Owner / Manager" ? "Owner" : e.notes }
          : e,
      );
    }
    // Ensure Jordan (Super Admin / Crew Lead) is present
    if (!merged.employees.some((e) => e.email?.toLowerCase() === "jtalltrades8500@gmail.com")) {
      merged.employees = [...merged.employees, defaultState.employees[1]];
    } else {
      merged.employees = merged.employees.map((e) =>
        e.email?.toLowerCase() === "jtalltrades8500@gmail.com"
          ? { ...e, name: "Jordan Tigano", role: "Sprayer" as const, notes: "Super Admin / Crew Lead" }
          : e,
      );
    }

    merged.settings = normalizeSettings(merged.settings);
    if (!merged.training?.length) merged.training = seedAcademy();
    if (!merged.trainingProgress) merged.trainingProgress = {};
    if (!merged.apprenticeProgress) merged.apprenticeProgress = {};
    return merged;

  } catch {
    return defaultState;
  }
}


type Ctx = {
  state: AppState;
  set: (updater: (s: AppState) => AppState) => void;
  reset: () => void;
};

const StoreContext = createContext<Ctx | null>(null);

// Fields that are shared across the whole company (synced via Supabase).
const SHARED_KEYS: (keyof AppState)[] = [
  "companyName", "company", "jobs", "customers", "crew", "employees",
  "products", "materials", "equipment", "estimates", "sessions", "settings", "training",
  "apprenticeProgress",
];

function pickShared(s: AppState): Partial<AppState> {
  const out: Partial<AppState> = {};
  for (const k of SHARED_KEYS) (out as any)[k] = (s as any)[k];
  return out;
}

function mergeShared(local: AppState, remote: Partial<AppState>): AppState {
  const merged: AppState = { ...local, ...remote } as AppState;
  // Guarantee boss row exists / is normalized
  if (!merged.employees?.some((e) => e.email?.toLowerCase() === "jlejeune0604@gmail.com")) {
    merged.employees = [...defaultState.employees, ...(merged.employees ?? [])];
  } else {
    merged.employees = merged.employees.map((e) =>
      e.email?.toLowerCase() === "jlejeune0604@gmail.com"
        ? { ...e, name: "Josh Lejeune", role: "Owner" }
        : e,
    );
  }
  merged.settings = normalizeSettings(merged.settings);
  if (!merged.training?.length) merged.training = seedAcademy();
  if (!merged.apprenticeProgress) merged.apprenticeProgress = {};
  return merged;

}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [hydrated, setHydrated] = useState(false);
  const applyingRemote = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Initial hydrate from localStorage, then Supabase.
  useEffect(() => {
    setState(load());
    setHydrated(true);
    (async () => {
      try {
        const { data } = await supabase
          .from("company_state")
          .select("data")
          .eq("id", "default")
          .maybeSingle();
        const remote = (data?.data ?? {}) as Partial<AppState>;
        if (remote && Object.keys(remote).length > 0) {
          applyingRemote.current = true;
          setState((prev) => mergeShared(prev, remote));
          setTimeout(() => { applyingRemote.current = false; }, 50);
        }
      } catch {}
    })();

    // Realtime subscription — other teammates' updates apply live.
    const channel = supabase
      .channel("company_state")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "company_state", filter: "id=eq.default" },
        (payload) => {
          const remote = ((payload.new as any)?.data ?? {}) as Partial<AppState>;
          if (!remote) return;
          applyingRemote.current = true;
          setState((prev) => mergeShared(prev, remote));
          setTimeout(() => { applyingRemote.current = false; }, 50);
        },
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Persist locally + push shared fields to Supabase (debounced).
  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    if (applyingRemote.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        if (!auth.user) return;
        await supabase.from("company_state").upsert({
          id: "default",
          data: pickShared(state) as any,
          updated_at: new Date().toISOString(),
          updated_by: auth.user.id,
        });
      } catch {}
    }, 600);
  }, [state, hydrated]);

  const set = (updater: (s: AppState) => AppState) => setState((s) => updater(s));
  const reset = () => setState(defaultState);

  return <StoreContext.Provider value={{ state, set, reset }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => setH(true), []);
  return h;
}


/** Company financial defaults (owner-entered) with safe fallbacks. */
export function useFinancials(): CompanyFinancials {
  const { state } = useStore();
  return financialsOf(state.settings?.financials);
}
