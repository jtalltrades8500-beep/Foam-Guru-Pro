// Shared Zod schemas for AI tools. Used by the server route to define tool
// schemas, and by the client to execute the tools against the local store.
import { z } from "zod";

export const createJobInput = z.object({
  customerName: z.string().describe("Customer name or partial match. If the customer doesn't exist yet, this becomes the new customer's name."),
  customerPhone: z.string().optional().describe("Phone number for a new customer (only if creating one)."),
  customerEmail: z.string().optional().describe("Email for a new customer (only if creating one)."),
  customerType: z.enum(["residential", "commercial"]).optional().describe("Customer type when creating a new one. Default residential."),
  address: z.string().optional().describe("Street address for the job site."),
  city: z.string().optional().describe("City, e.g. 'Lafayette, LA'."),
  foamType: z.enum(["closed-cell", "open-cell"]).describe("Type of foam."),
  scope: z.string().describe("Short description of the work, e.g. 'Attic 1,800 sqft @ 2\" CC'."),
  squareFeet: z.number().optional().describe("Approximate square footage."),
  thicknessIn: z.number().optional().describe("Target thickness in inches."),
  scheduledFor: z.string().describe("ISO datetime for when the job is scheduled. Compute the actual date from relative phrases like 'next Tuesday at 8am' using today's date."),
  crewLeadName: z.string().optional().describe("Crew lead or foreman name (partial match ok)."),
  priority: z.enum(["low", "normal", "high"]).optional(),
  notes: z.string().optional(),
});

export const createCustomerInput = z.object({
  name: z.string(),
  type: z.enum(["residential", "commercial"]).optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});


export const scheduleJobInput = z.object({
  jobCode: z.string().describe("Job code like 'JOB-1042' or short id like 'j2'."),
  scheduledFor: z.string().optional().describe("New ISO datetime."),
  crewLeadName: z.string().optional(),
  status: z.enum(["scheduled", "in_progress", "completed", "needs_attention"]).optional(),
  notes: z.string().optional(),
});

export const findCustomerInput = z.object({ query: z.string() });
export const findCrewInput = z.object({ query: z.string() });
export const listJobsInput = z.object({
  days: z.number().optional().describe("Show jobs scheduled within this many days from now. Default 14."),
  status: z.enum(["scheduled", "in_progress", "completed", "needs_attention"]).optional(),
});

export const addEmployeeInput = z.object({
  name: z.string(),
  role: z.enum(["Owner", "Sprayer", "Helper", "Foreman", "Office", "Other"]).optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  payType: z.enum(["hourly", "daily", "salary"]).optional(),
  hourlyRate: z.number().optional(),
  dailyRate: z.number().optional(),
  annualSalary: z.number().optional(),
  notes: z.string().optional(),
});

export const addCrewMemberInput = z.object({
  name: z.string(),
  role: z.enum(["Lead Sprayer", "Sprayer", "Helper", "Foreman"]).optional(),
  certs: z.array(z.string()).optional(),
});

export const updateCustomerInput = z.object({
  customerName: z.string().describe("Existing customer name (fuzzy match)."),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export const logMaterialReceiptInput = z.object({
  productName: z.string().describe("Foam product name fragment, e.g. 'CC-2.0'."),
  lotNumber: z.string(),
  gallons: z.number().describe("Total gallons received (A+B combined for a set: 110)."),
  costPerGallon: z.number().optional(),
});

export const saveEstimateInput = z.object({
  customerName: z.string(),
  foamType: z.enum(["closed-cell", "open-cell"]),
  areas: z.array(z.object({
    name: z.string(),
    lengthFt: z.number(),
    widthFt: z.number(),
    thicknessIn: z.number(),
  })).min(1),
  laborRatePerBf: z.number().optional(),
  overheadPct: z.number().optional(),
  marginPct: z.number().optional(),
  taxPct: z.number().optional(),
});

export const updateCompanyProfileInput = z.object({
  legalName: z.string().optional(),
  dba: z.string().optional(),
  street: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  website: z.string().optional(),
  ein: z.string().optional(),
  licenseNumber: z.string().optional(),
  insuranceCarrier: z.string().optional(),
  insurancePolicy: z.string().optional(),
});

export const printReportInput = z.object({
  kind: z.enum(["work_order", "estimate", "usage", "schedule"]).describe("Report type."),
  jobCode: z.string().optional().describe("Required for work_order."),
  estimateCode: z.string().optional().describe("Required for estimate."),
  days: z.number().optional().describe("For usage/schedule: window in days from today. Default 14."),
});

export const searchFoamBrandsInput = z.object({
  query: z.string().describe("Brand or product name fragment, e.g. 'Heatlok', 'WALLTITE', 'oc'."),
});

export const lookupFoamSpecsInput = z.object({
  brand: z.string().describe("Manufacturer/brand name, e.g. 'Demilec (Huntsman)'."),
  product: z.string().describe("Product name, e.g. 'Heatlok HFO Pro'."),
});

export const startApprenticeshipInput = z.object({
  employeeName: z.string().describe("Employee name or partial match. If they aren't on the roster yet they are added as an Apprentice."),
  startDate: z.string().optional().describe("ISO date (YYYY-MM-DD) the 2-week program starts. Defaults to today."),
});

export const apprenticeStatusInput = z.object({
  employeeName: z.string().optional().describe("Leave empty to report on every active apprentice."),
});

export const completeApprenticeTaskInput = z.object({
  employeeName: z.string().describe("Apprentice name or partial match."),
  day: z.number().describe("Program day number, 1-10."),
  taskLabel: z.string().optional().describe("Task text fragment to check off. Omit to mark the whole day's tasks complete."),
});

export type ToolName =
  | "prepare_job"
  | "create_job"
  | "create_customer"
  | "schedule_job"
  | "find_customer"
  | "find_crew"
  | "list_jobs"
  | "add_employee"
  | "add_crew_member"
  | "update_customer"
  | "log_material_receipt"
  | "save_estimate"
  | "update_company_profile"
  | "print_report"
  | "search_foam_brands"
  | "lookup_foam_specs"
  | "start_apprenticeship"
  | "apprentice_status"
  | "complete_apprentice_task";

export const TOOL_DESCRIPTIONS: Record<ToolName, string> = {
  prepare_job: "Prepare a complete job for final user approval without creating it. The app then logs it instantly after spoken or tapped confirmation.",
  create_job: "Create a new spray foam job. If the customer already exists (find_customer match), it's linked; otherwise a new customer is auto-created from customerName/phone/email/address. Never ask the user to add a customer first — just create the job.",
  create_customer: "Create a customer record without creating a job.",
  schedule_job: "Update an existing job: reschedule, reassign crew lead, change status, or add notes.",
  find_customer: "Search for a customer by name fragment.",
  find_crew: "Search for a crew member by name fragment.",
  list_jobs: "List upcoming or recent jobs on the schedule.",
  add_employee: "Add a person to the company employee roster (pay/HR side). Use when the user says 'add employee', 'hire', or gives a name + pay rate.",
  add_crew_member: "Add a person to the field crew (Lead Sprayer / Sprayer / Helper / Foreman) — the people who show up on jobs.",
  update_customer: "Update phone / email / address / notes on an existing customer.",
  log_material_receipt: "Record a new material lot received from the supplier so inventory reflects it. Prefer to pass an exact brand+product from search_foam_brands so the spec sheet auto-loads.",
  save_estimate: "Save a computed bid/estimate for a customer. Areas are length x width x thickness (in inches). Pricing knobs default to LA norms.",
  update_company_profile: "Update the company profile fields (legal name, address, EIN, insurance, license, contact info). Used on printed documents.",
  print_report: "Open a printable, PDF-ready report in a new tab. Use for 'print my schedule', 'send Josh the work order for JOB-1042', 'email the estimate to the customer'.",
  search_foam_brands: "Live-search the spray foam brand/product catalog. Use when the user mentions a brand or asks 'what foam brands do we support' or 'find a closed-cell HFO product'.",
  start_apprenticeship: "Enroll an employee in the 2-week (10 workday) apprenticeship program. Use for 'start Cody's apprenticeship' or 'put the new guy through training'.",
  apprentice_status: "Report apprenticeship progress: current day, percent complete, open tasks, and whether the AI comprehension checks passed.",
  complete_apprentice_task: "Check off apprenticeship task(s) for a given program day. Use for 'mark day 3 done for Cody'.",
  lookup_foam_specs: "Fetch the AI-parsed technical data sheet (density, R/in, yield/set, mix ratio, temps, fire rating, VOC) for a brand+product. Use when the user asks 'what's the R-value of X', 'yield per set for Heatlok', or after picking a product to log.",
};



