import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import {
  PRODUCTS, EQUIPMENT, JOBS, CUSTOMERS, CREW, MATERIALS, ESTIMATES,
  type Customer, type CrewMember, type FoamProduct, type MaterialLot,
  type Equipment, type Job, type Estimate,
} from "./seed";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";




export type Role = "super_admin" | "owner" | "field";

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
  sessionGroupId?: string;
  equipmentId?: string;
  durationSeconds?: number;
  laborEntries?: { employeeId: string; startedAt: string; endedAt?: string }[];
};

export type EmployeeTimeEntry = {
  id: string;
  employeeId: string;
  jobId?: string;
  clockedInAt: string;
  clockedOutAt?: string;
  setsSprayed: number;
};

export type ChatMsg = { id: string; role: "user" | "assistant"; content: string; ts: string };

export type Employee = {
  id: string;
  name: string;
  role: "Owner" | "Sprayer" | "Helper" | "Foreman" | "Office" | "Other";
  phone?: string;
  email?: string;
  hireDate?: string;
  active: boolean;
  payType: "hourly" | "salary" | "daily" | "per_set";
  hourlyRate?: number;
  overtimeRate?: number;
  annualSalary?: number;
  dailyRate?: number;
  perSetRate?: number;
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
  timeEntries: EmployeeTimeEntry[];
  chat: ChatMsg[];
  settings: {
    thresholds: { dewPointSpreadF: number; pressureDeltaPsi: number; hoseDeltaF: number };
    notifications: {
      lowMaterial: boolean;
      readinessFail: boolean;
      estimateFollowup: boolean;
      crewJobReminder: boolean;
      productionVariance: boolean;
    };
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
  timeEntries: [],
  chat: [],
  settings: {
    thresholds: { dewPointSpreadF: 5, pressureDeltaPsi: 200, hoseDeltaF: 10 },
    notifications: {
      lowMaterial: true,
      readinessFail: true,
      estimateFollowup: true,
      crewJobReminder: true,
      productionVariance: true,
    },
  },
};


function load(): { state: AppState; error?: string } {
  if (typeof window === "undefined") return { state: defaultState };
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { state: defaultState };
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

    return { state: merged };
  } catch (error) {
    return {
      state: defaultState,
      error: error instanceof Error ? `Local data could not be loaded: ${error.message}` : "Local data could not be loaded.",
    };
  }
}


type Ctx = {
  state: AppState;
  set: (updater: (s: AppState) => AppState) => void;
  loadDemoData: () => boolean;
  syncStatus: "loading" | "syncing" | "synced" | "local-only" | "error";
  syncError: string | null;
  storageError: string | null;
};

const StoreContext = createContext<Ctx | null>(null);

// Fields that are shared across the whole company (synced via Supabase).
const SHARED_KEYS: (keyof AppState)[] = [
  "companyName", "company", "jobs", "customers", "crew", "employees",
  "products", "materials", "equipment", "estimates", "sessions", "timeEntries", "settings",
];

function pickShared(s: AppState): Json {
  const out: { [key: string]: Json | undefined } = {};
  for (const key of SHARED_KEYS) {
    const serialized = JSON.stringify(s[key]);
    if (serialized !== undefined) out[key] = JSON.parse(serialized) as Json;
  }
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
  return merged;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [hydrated, setHydrated] = useState(false);
  const [remoteWritable, setRemoteWritable] = useState(false);
  const [syncStatus, setSyncStatus] = useState<Ctx["syncStatus"]>("loading");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const applyingRemote = useRef(false);
  const stateRef = useRef(state);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => { stateRef.current = state; }, [state]);

  // Initial hydrate from localStorage, then Supabase.
  useEffect(() => {
    const local = load();
    setState(local.state);
    setHydrated(true);
    if (local.error) setStorageError(local.error);
    let cancelled = false;
    async function hydrateRemote() {
      try {
        const { data, error } = await supabase
          .from("company_state")
          .select("data")
          .eq("id", "default")
          .maybeSingle();
        if (error) throw error;
        const remote = (data?.data ?? {}) as Partial<AppState>;
        if (cancelled) return;
        if (remote && Object.keys(remote).length > 0) {
          applyingRemote.current = true;
          setState((prev) => mergeShared(prev, remote));
          setTimeout(() => { applyingRemote.current = false; }, 50);
        }
        setRemoteWritable(true);
        setSyncStatus("synced");
        setSyncError(null);
      } catch (error) {
        if (cancelled) return;
        setRemoteWritable(false);
        setSyncStatus("local-only");
        setSyncError(error instanceof Error ? error.message : "Could not load shared company data.");
      }
    }
    void hydrateRemote();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || !session) {
        setRemoteWritable(false);
        setSyncStatus("local-only");
        setSyncError("Sign in to sync changes across devices.");
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        window.setTimeout(() => { void hydrateRemote(); }, 0);
      }
    });

    // Realtime subscription — other teammates' updates apply live.
    const channel = supabase
      .channel("company_state")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "company_state", filter: "id=eq.default" },
        (payload) => {
          const remote = ((payload.new as { data?: Json } | null)?.data ?? {}) as Partial<AppState>;
          if (!remote) return;
          applyingRemote.current = true;
          setState((prev) => mergeShared(prev, remote));
          setTimeout(() => { applyingRemote.current = false; }, 50);
        },
      )
      .subscribe((status, error) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setSyncStatus("error");
          setSyncError(error?.message ?? "Realtime updates are unavailable.");
        }
      });

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const online = () => setRetryVersion((n) => n + 1);
    const offline = () => {
      setSyncStatus("local-only");
      setSyncError("Offline. Changes are saved on this device but are not synced yet.");
    };
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
    };
  }, []);

  // Persist locally + push shared fields to Supabase (debounced).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      setStorageError(null);
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : "Could not save data on this device.");
    }
    if (!remoteWritable || applyingRemote.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        const { data: auth, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!auth.user) {
          setSyncStatus("local-only");
          setSyncError("Sign in to sync changes across devices.");
          return;
        }
        setSyncStatus("syncing");
        const { error } = await supabase.from("company_state").upsert({
          id: "default",
          data: pickShared(state),
          updated_at: new Date().toISOString(),
          updated_by: auth.user.id,
        });
        if (error) throw error;
        setSyncStatus("synced");
        setSyncError(null);
      } catch (error) {
        setSyncStatus("error");
        setSyncError(error instanceof Error ? error.message : "Could not sync company data.");
      }
    }, 600);
  }, [state, hydrated, remoteWritable, retryVersion]);

  const set = (updater: (s: AppState) => AppState) => setState((s) => updater(s));
  const loadDemoData = () => {
    if (!remoteWritable) return false;
    const hasBusinessRecords = (current: AppState) =>
      current.jobs.length > 0 || current.customers.length > 0 || current.crew.length > 0 ||
      current.materials.length > 0 || current.estimates.length > 0 || current.sessions.length > 0;
    if (hasBusinessRecords(stateRef.current)) return false;
    setState((current) => {
      if (hasBusinessRecords(current)) return current;
      return {
        ...current,
        jobs: JOBS,
        customers: CUSTOMERS,
        crew: CREW,
        materials: MATERIALS,
        estimates: ESTIMATES,
        equipment: EQUIPMENT,
      };
    });
    return true;
  };

  return <StoreContext.Provider value={{ state, set, loadDemoData, syncStatus, syncError, storageError }}>{children}</StoreContext.Provider>;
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

