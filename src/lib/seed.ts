// Seed demo data for Foam Guru — Bayou Spray Foam Solutions (Lafayette, LA).

export type JobStatus = "scheduled" | "in_progress" | "completed" | "needs_attention";
export type Job = {
  id: string;
  code: string;
  customerId: string;
  address: string;
  city: string;
  scope: string;
  foamType: "open-cell" | "closed-cell";
  targetThicknessIn: number;
  targetBoardFeet: number;
  quotedPrice: number;
  actualCost?: number;
  status: JobStatus;
  scheduledFor: string; // ISO
  crewIds: string[];
  productId: string;
  yieldPct?: number;
  gallonsUsed?: number;
  boardFeetInstalled?: number;
  notes?: string;
  photos?: string[];
  completedAt?: string;
  closeoutChecklist?: Record<string, boolean>;
  signatureDataUrl?: string;
  readinessCheck?: {
    status: "READY" | "CAUTION" | "DO_NOT_SPRAY";
    checkedAt: string;
    ambientF: number;
    substrateF: number;
    rh: number;
    aHoseF: number;
    bHoseF: number;
    aPsi: number;
    bPsi: number;
  };
  fieldSessionBaseline?: { boardFeet: number; gallons: number };
};

export type Customer = {
  id: string;
  name: string;
  type: "residential" | "commercial";
  phone: string;
  email: string;
  address: string;
  balance: number;
  notes?: string;
};

export type CrewMember = {
  id: string;
  name: string;
  role: "Lead Sprayer" | "Sprayer" | "Helper" | "Foreman";
  phone?: string;
  certs: string[];
  active: boolean;
  triggerHoursYtd: number;
  avgYieldPct: number;
  qualityScore: number;
  callbacks: number;
  employeeId?: string;
};

export type FoamProduct = {
  id: string;
  name: string;
  manufacturer: string;
  type: "open-cell" | "closed-cell";
  theoreticalBfPerSet: number;
  costPerSet: number;
  ambientMinF: number;
  ambientMaxF: number;
  substrateMinF: number;
  hoseTempF: [number, number];
};

export type MaterialLot = {
  id: string;
  productId: string;
  lotNumber: string;
  received: string;
  opened?: string;
  gallonsRemaining: number;
  gallonsTotal: number;
  reorderLevel: number;
  costPerGallon: number;
};

export type Equipment = {
  id: string;
  name: string;
  model: string;
  serial: string;
  runtimeHours: number;
  nextServiceHours: number;
  lastServiced: string;
  status: "ok" | "service_due" | "needs_repair";
  issues: string[];
};

export type Estimate = {
  id: string;
  code: string;
  customerId: string;
  convertedToJobId?: string;
  createdAt: string;
  status: "draft" | "sent" | "viewed" | "approved" | "declined";
  areas: { name: string; lengthFt: number; widthFt: number; thicknessIn: number }[];
  productId: string;
  laborRatePerBf: number;
  overheadPct: number;
  marginPct: number;
  taxPct: number;
  total: number;
};

const now = new Date();
const iso = (d: Date) => d.toISOString();
const dayOffset = (n: number) => { const d = new Date(now); d.setDate(d.getDate() + n); return d; };

export const CUSTOMERS: Customer[] = [
  { id: "c1", name: "Boudreaux Residence", type: "residential", phone: "(337) 555-0143", email: "boudreaux@example.com", address: "1204 Bayou Vista Dr, Lafayette, LA", balance: 0, notes: "Roof deck retrofit, wants quiet install." },
  { id: "c2", name: "Acadiana Custom Homes", type: "commercial", phone: "(337) 555-0187", email: "ops@acadianahomes.example", address: "890 Ambassador Caffery Pkwy, Lafayette, LA", balance: 12400, notes: "Preferred builder — 6 homes/yr." },
  { id: "c3", name: "Thibodaux Warehouse", type: "commercial", phone: "(985) 555-0102", email: "facility@thibwarehouse.example", address: "22 Industrial Rd, Thibodaux, LA", balance: 0 },
  { id: "c4", name: "LeBlanc Camp", type: "residential", phone: "(337) 555-0166", email: "l.leblanc@example.com", address: "45 Cypress Point, Henderson, LA", balance: 2100 },
  { id: "c5", name: "Broussard Elementary", type: "commercial", phone: "(337) 555-0110", email: "facilities@broussardschool.example", address: "512 School House Ln, Broussard, LA", balance: 0, notes: "After-hours only." },
  { id: "c6", name: "Guidry Metal Building", type: "commercial", phone: "(337) 555-0155", email: "guidry@metalbuild.example", address: "77 Progress St, New Iberia, LA", balance: 5600 },
  { id: "c7", name: "Hebert Residence", type: "residential", phone: "(337) 555-0193", email: "hebert@example.com", address: "310 Live Oak Ave, Youngsville, LA", balance: 0 },
  { id: "c8", name: "Doucet Rental Properties", type: "commercial", phone: "(337) 555-0128", email: "doucet@rentals.example", address: "PO Box 44, Carencro, LA", balance: 800 },
];

export const CREW: CrewMember[] = [
  { id: "u1", name: "Remy Hebert", role: "Lead Sprayer", certs: ["SPFA PCP", "OSHA 30"], active: true, triggerHoursYtd: 412, avgYieldPct: 96, qualityScore: 94, callbacks: 1 },
  { id: "u2", name: "Trey Landry", role: "Sprayer", certs: ["SPFA PCP"], active: true, triggerHoursYtd: 338, avgYieldPct: 92, qualityScore: 89, callbacks: 2 },
  { id: "u3", name: "Beau Doucet", role: "Helper", certs: ["OSHA 10"], active: true, triggerHoursYtd: 210, avgYieldPct: 88, qualityScore: 85, callbacks: 0 },
  { id: "u4", name: "Marcel Guidry", role: "Foreman", certs: ["SPFA PCP", "OSHA 30", "First Aid"], active: true, triggerHoursYtd: 145, avgYieldPct: 97, qualityScore: 96, callbacks: 0 },
  { id: "u5", name: "Cade Melancon", role: "Sprayer", certs: ["SPFA PCP"], active: true, triggerHoursYtd: 290, avgYieldPct: 90, qualityScore: 87, callbacks: 3 },
  { id: "u6", name: "Jules Fontenot", role: "Helper", certs: [], active: false, triggerHoursYtd: 60, avgYieldPct: 84, qualityScore: 80, callbacks: 1 },
];

export const PRODUCTS: FoamProduct[] = [
  { id: "p1", name: "BayouSeal CC-2.0", manufacturer: "GulfPolymer", type: "closed-cell", theoreticalBfPerSet: 4000, costPerSet: 1450, ambientMinF: 50, ambientMaxF: 110, substrateMinF: 50, hoseTempF: [125, 135] },
  { id: "p2", name: "BayouSeal CC-1.75", manufacturer: "GulfPolymer", type: "closed-cell", theoreticalBfPerSet: 4500, costPerSet: 1380, ambientMinF: 45, ambientMaxF: 110, substrateMinF: 45, hoseTempF: [120, 130] },
  { id: "p3", name: "AcadianaAir OC-0.5", manufacturer: "GulfPolymer", type: "open-cell", theoreticalBfPerSet: 16000, costPerSet: 1200, ambientMinF: 40, ambientMaxF: 110, substrateMinF: 40, hoseTempF: [110, 125] },
  { id: "p4", name: "StormShield CC-2.2 HFO", manufacturer: "DeepSouth Foam", type: "closed-cell", theoreticalBfPerSet: 4100, costPerSet: 1620, ambientMinF: 25, ambientMaxF: 120, substrateMinF: 30, hoseTempF: [115, 130] },
];

export const MATERIALS: MaterialLot[] = [
  { id: "m1", productId: "p1", lotNumber: "GP-CC20-8842", received: iso(dayOffset(-14)), opened: iso(dayOffset(-2)), gallonsRemaining: 68, gallonsTotal: 110, reorderLevel: 55, costPerGallon: 13.2 },
  { id: "m2", productId: "p1", lotNumber: "GP-CC20-8901", received: iso(dayOffset(-3)), gallonsRemaining: 110, gallonsTotal: 110, reorderLevel: 55, costPerGallon: 13.2 },
  { id: "m3", productId: "p3", lotNumber: "GP-OC05-4410", received: iso(dayOffset(-10)), opened: iso(dayOffset(-7)), gallonsRemaining: 42, gallonsTotal: 110, reorderLevel: 55, costPerGallon: 7.5 },
  { id: "m4", productId: "p4", lotNumber: "DS-HFO-2261", received: iso(dayOffset(-1)), gallonsRemaining: 110, gallonsTotal: 110, reorderLevel: 55, costPerGallon: 14.7 },
  { id: "m5", productId: "p2", lotNumber: "GP-CC175-7712", received: iso(dayOffset(-20)), opened: iso(dayOffset(-15)), gallonsRemaining: 22, gallonsTotal: 110, reorderLevel: 55, costPerGallon: 12.5 },
];

export const EQUIPMENT: Equipment[] = [
  { id: "e1", name: "Rig 1 — Reactor E-30", model: "Graco Reactor E-30", serial: "RE30-11482", runtimeHours: 1842, nextServiceHours: 2000, lastServiced: iso(dayOffset(-45)), status: "ok", issues: [] },
  { id: "e2", name: "Rig 1 — Fusion AP Gun", model: "Graco Fusion AP", serial: "FAP-4471", runtimeHours: 218, nextServiceHours: 240, lastServiced: iso(dayOffset(-20)), status: "service_due", issues: ["Side seal wear noted 7/10"] },
  { id: "e3", name: "Rig 2 — Reactor 2 H-XP2", model: "Graco Reactor 2 H-XP2", serial: "RXP-22013", runtimeHours: 610, nextServiceHours: 1000, lastServiced: iso(dayOffset(-10)), status: "ok", issues: [] },
  { id: "e4", name: "Rig 2 — Fusion AP Gun", model: "Graco Fusion AP", serial: "FAP-9902", runtimeHours: 92, nextServiceHours: 240, lastServiced: iso(dayOffset(-5)), status: "ok", issues: [] },
  { id: "e5", name: "Compressor — Rig 1", model: "Ingersoll Rand 2475", serial: "IR-8871", runtimeHours: 3120, nextServiceHours: 3200, lastServiced: iso(dayOffset(-60)), status: "service_due", issues: ["Approaching 3200h service."] },
];

export const JOBS: Job[] = [
  { id: "j1", code: "JOB-1042", customerId: "c1", address: "1204 Bayou Vista Dr", city: "Lafayette, LA", scope: "Roof deck 2,400 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 4800, quotedPrice: 8640, status: "in_progress", scheduledFor: iso(dayOffset(0)), crewIds: ["u1", "u3"], productId: "p1", yieldPct: 94, gallonsUsed: 62, boardFeetInstalled: 2350 },
  { id: "j2", code: "JOB-1043", customerId: "c2", address: "890 Ambassador Caffery — Lot 14", city: "Lafayette, LA", scope: "New construction attic 3,100 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 6200, quotedPrice: 11160, status: "scheduled", scheduledFor: iso(dayOffset(0)), crewIds: ["u4", "u5"], productId: "p1" },
  { id: "j3", code: "JOB-1041", customerId: "c3", address: "22 Industrial Rd", city: "Thibodaux, LA", scope: "Warehouse ceiling 8,000 sqft @ 3\" OC", foamType: "open-cell", targetThicknessIn: 3, targetBoardFeet: 24000, quotedPrice: 24000, actualCost: 15200, status: "completed", scheduledFor: iso(dayOffset(-2)), crewIds: ["u1", "u2", "u3"], productId: "p3", yieldPct: 97, gallonsUsed: 168, boardFeetInstalled: 24500 },
  { id: "j4", code: "JOB-1040", customerId: "c4", address: "45 Cypress Point", city: "Henderson, LA", scope: "Camp underside 900 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 1800, quotedPrice: 3600, status: "needs_attention", scheduledFor: iso(dayOffset(-5)), crewIds: ["u2"], productId: "p1", yieldPct: 82, gallonsUsed: 55, boardFeetInstalled: 1650, notes: "Customer reported tacky spot near south corner. Callback scheduled." },
  { id: "j5", code: "JOB-1044", customerId: "c5", address: "512 School House Ln", city: "Broussard, LA", scope: "After-hours cafeteria retrofit 1,800 sqft @ 3\" CC", foamType: "closed-cell", targetThicknessIn: 3, targetBoardFeet: 5400, quotedPrice: 12960, status: "scheduled", scheduledFor: iso(dayOffset(1)), crewIds: ["u4", "u3"], productId: "p4" },
  { id: "j6", code: "JOB-1045", customerId: "c6", address: "77 Progress St", city: "New Iberia, LA", scope: "Metal building interior 5,200 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 10400, quotedPrice: 18720, status: "scheduled", scheduledFor: iso(dayOffset(2)), crewIds: ["u1", "u5"], productId: "p2" },
  { id: "j7", code: "JOB-1039", customerId: "c7", address: "310 Live Oak Ave", city: "Youngsville, LA", scope: "Attic seal 1,600 sqft @ 5\" OC", foamType: "open-cell", targetThicknessIn: 5, targetBoardFeet: 8000, quotedPrice: 8400, actualCost: 5100, status: "completed", scheduledFor: iso(dayOffset(-4)), crewIds: ["u2", "u3"], productId: "p3", yieldPct: 95, gallonsUsed: 58, boardFeetInstalled: 8100 },
  { id: "j8", code: "JOB-1038", customerId: "c8", address: "128 Cottage Ln — Unit B", city: "Carencro, LA", scope: "Rental crawlspace 600 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 1200, quotedPrice: 2640, actualCost: 1700, status: "completed", scheduledFor: iso(dayOffset(-7)), crewIds: ["u5"], productId: "p2", yieldPct: 93, gallonsUsed: 28, boardFeetInstalled: 1180 },
  { id: "j9", code: "JOB-1046", customerId: "c2", address: "890 Ambassador Caffery — Lot 15", city: "Lafayette, LA", scope: "New construction 3,100 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 6200, quotedPrice: 11160, status: "scheduled", scheduledFor: iso(dayOffset(3)), crewIds: ["u4", "u5"], productId: "p1" },
  { id: "j10", code: "JOB-1037", customerId: "c1", address: "1204 Bayou Vista Dr — garage", city: "Lafayette, LA", scope: "Garage ceiling 500 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 1000, quotedPrice: 2200, actualCost: 1350, status: "completed", scheduledFor: iso(dayOffset(-10)), crewIds: ["u1"], productId: "p1", yieldPct: 96, gallonsUsed: 22, boardFeetInstalled: 1010 },
  { id: "j11", code: "JOB-1047", customerId: "c6", address: "77 Progress St — office annex", city: "New Iberia, LA", scope: "Office annex 1,200 sqft @ 2\" CC", foamType: "closed-cell", targetThicknessIn: 2, targetBoardFeet: 2400, quotedPrice: 4320, status: "scheduled", scheduledFor: iso(dayOffset(5)), crewIds: ["u2", "u3"], productId: "p1" },
  { id: "j12", code: "JOB-1036", customerId: "c3", address: "22 Industrial Rd — office", city: "Thibodaux, LA", scope: "Office ceiling 1,400 sqft @ 3\" CC", foamType: "closed-cell", targetThicknessIn: 3, targetBoardFeet: 4200, quotedPrice: 9240, actualCost: 5800, status: "completed", scheduledFor: iso(dayOffset(-14)), crewIds: ["u1", "u5"], productId: "p4", yieldPct: 91, gallonsUsed: 48, boardFeetInstalled: 4180 },
];

export const ESTIMATES: Estimate[] = [
  { id: "es1", code: "EST-2211", customerId: "c2", createdAt: iso(dayOffset(-1)), status: "sent", areas: [{ name: "Lot 16 attic", lengthFt: 62, widthFt: 50, thicknessIn: 2 }], productId: "p1", laborRatePerBf: 0.35, overheadPct: 10, marginPct: 22, taxPct: 9.45, total: 11890 },
  { id: "es2", code: "EST-2210", customerId: "c7", createdAt: iso(dayOffset(-3)), status: "approved", areas: [{ name: "Bonus room", lengthFt: 24, widthFt: 22, thicknessIn: 5 }], productId: "p3", laborRatePerBf: 0.18, overheadPct: 10, marginPct: 25, taxPct: 9.45, total: 4180 },
  { id: "es3", code: "EST-2209", customerId: "c4", createdAt: iso(dayOffset(-6)), status: "viewed", areas: [{ name: "Boat house", lengthFt: 30, widthFt: 20, thicknessIn: 2 }], productId: "p1", laborRatePerBf: 0.35, overheadPct: 10, marginPct: 22, taxPct: 9.45, total: 2620 },
  { id: "es4", code: "EST-2208", customerId: "c8", createdAt: iso(dayOffset(-9)), status: "declined", areas: [{ name: "Unit A crawl", lengthFt: 40, widthFt: 15, thicknessIn: 2 }], productId: "p2", laborRatePerBf: 0.35, overheadPct: 10, marginPct: 22, taxPct: 9.45, total: 2600 },
  { id: "es5", code: "EST-2212", customerId: "c5", createdAt: iso(dayOffset(0)), status: "draft", areas: [{ name: "Gym roof deck", lengthFt: 90, widthFt: 60, thicknessIn: 3 }], productId: "p4", laborRatePerBf: 0.40, overheadPct: 12, marginPct: 24, taxPct: 9.45, total: 34600 },
];

// 6-week revenue/profit history for charts
export const REVENUE_HISTORY = Array.from({ length: 12 }, (_, i) => {
  const weekAgo = 11 - i;
  const revenue = 18000 + Math.round(Math.sin(i * 0.7) * 5200 + i * 900 + (i % 3) * 1200);
  const cost = Math.round(revenue * (0.58 + Math.sin(i * 0.5) * 0.04));
  return { week: `W-${weekAgo}`, revenue, cost, profit: revenue - cost };
});

export const YIELD_HISTORY = Array.from({ length: 14 }, (_, i) => ({
  day: `D-${13 - i}`,
  yield: Math.round(88 + Math.sin(i * 0.9) * 4 + (i % 4)),
  target: 95,
}));
