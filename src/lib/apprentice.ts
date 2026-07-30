// Two-week (10 work day) apprenticeship program for new hires.
// Each day links to an Academy module by title so content stays single-sourced.

export type ApprenticeTask = { id: string; label: string };

export type ApprenticeDay = {
  id: string;
  day: number; // 1..10
  week: 1 | 2;
  title: string;
  summary: string;
  linkedModuleTitle?: string;
  objectives: string[];
  tasks: ApprenticeTask[];
  questions: string[];
};

export type AiCheckResult = {
  passed: boolean;
  score: number; // 0-100
  notes: string;
  ts: string;
};

export type ApprenticeRecord = {
  startDate?: string; // yyyy-mm-dd
  tasks: Record<string, boolean>;
  aiChecks: Record<string, AiCheckResult>;
  signedOffBy?: string;
  signedOffAt?: string;
};

export const EMPTY_APPRENTICE_RECORD: ApprenticeRecord = { tasks: {}, aiChecks: {} };

const d = (
  day: number,
  title: string,
  summary: string,
  objectives: string[],
  tasks: string[],
  questions: string[],
  linkedModuleTitle?: string,
): ApprenticeDay => ({
  id: `ap-day-${day}`,
  day,
  week: day <= 5 ? 1 : 2,
  title,
  summary,
  linkedModuleTitle,
  objectives,
  tasks: tasks.map((label, i) => ({ id: `ap-day-${day}-t${i + 1}`, label })),
  questions,
});

export const APPRENTICE_PROGRAM: ApprenticeDay[] = [
  d(
    1,
    "Orientation & jobsite conduct",
    "Who we are, how we work, and what's expected on a customer's property.",
    [
      "Know the company, the crew, and the chain of command",
      "Understand call times, timekeeping, and no-show policy",
      "Understand customer-facing conduct and property protection",
    ],
    [
      "Complete paperwork and emergency contact info",
      "Review company policy and safety handbook",
      "Shadow a crew lead for a full jobsite walkthrough",
      "Log your first shift start/stop in Field mode",
    ],
    [
      "Who do you call first if something goes wrong on a jobsite?",
      "What are the three things you always protect on a customer's property?",
      "When do you clock in and what counts as billable time?",
    ],
  ),
  d(
    2,
    "PPE & safety fundamentals",
    "Respirators, suits, gloves, and the rules that keep you out of the hospital.",
    [
      "Select and inspect the correct PPE for spray foam work",
      "Perform a respirator seal check",
      "Know re-entry times and ventilation requirements",
    ],
    [
      "Read the PPE & Safety Fundamentals Academy module",
      "Fit-test your respirator with a crew lead watching",
      "Assemble your own PPE kit and store it on the truck",
      "Locate the fire extinguisher and eye wash on the rig",
    ],
    [
      "What cartridge type does the full-face respirator need for SPF work?",
      "What is the minimum re-entry time for occupants after spraying?",
      "How far must the fire extinguisher be from the spray area?",
      "What do you do if your suit tears mid-spray?",
    ],
    "PPE & Safety Fundamentals",
  ),
  d(
    3,
    "Chemicals 101 — A side & B side",
    "What's in the drums, how a set works, storage, and spill response.",
    [
      "Explain the difference between A side (ISO) and B side (resin)",
      "Understand what a 'set' is and how it's tracked",
      "Handle storage temperature and spill response correctly",
    ],
    [
      "Identify A and B drums on the rig without looking at labels",
      "Read an SDS for both sides and note the hazards",
      "Practice a dry-run spill containment with the crew lead",
      "Log a material set into the app under Materials",
    ],
    [
      "Which side is the isocyanate, and why does that matter for PPE?",
      "How many gallons are in one full set, and how is it split?",
      "What temperature range do the drums need to stay in?",
      "What is the first step if B side spills on the ground?",
    ],
  ),
  d(
    4,
    "Rig & proportioner walkthrough",
    "The Graco, the hoses, the generator — and the daily startup checks.",
    [
      "Run the daily startup checklist unsupervised",
      "Read pressures and temperatures and know the target ranges",
      "Recognize an off-ratio condition on the gauges",
    ],
    [
      "Read the Equipment Setup & Daily Checks Academy module",
      "Perform a full startup check with a crew lead signing off",
      "Record generator fuel and oil levels",
      "Photograph the gauge panel at operating pressure",
    ],
    [
      "What are the target A and B temperatures at startup?",
      "What pressure range does closed cell run at?",
      "What does a 200+ PSI split between A and B tell you?",
      "Name three things you inspect on the hose before spraying.",
    ],
    "Equipment Setup & Daily Checks",
  ),
  d(
    5,
    "Hoses, gun care & shutdown",
    "Handling hose without kinking it, cleaning the gun, and closing out the day.",
    [
      "Deploy and recover hose without kinks or damage",
      "Disassemble, clean, and reassemble the spray gun",
      "Complete the end-of-day shutdown sequence",
    ],
    [
      "Deploy and recover 100+ ft of hose solo",
      "Clean the gun tip and mix chamber under supervision",
      "Relieve hose pressure and cap the drums",
      "Log the day's chemical usage in the app",
    ],
    [
      "Why do you relieve hose pressure before shutdown?",
      "What do you flush the gun with at end of day?",
      "What happens if a heated hose is left kinked overnight?",
      "Where do you log chemical usage and why does it matter?",
    ],
  ),
  d(
    6,
    "Substrate prep, masking & containment",
    "The work that decides whether the foam sticks and the customer stays happy.",
    [
      "Evaluate a substrate for moisture, temperature, and contamination",
      "Mask and contain a work area properly",
      "Know when NOT to spray",
    ],
    [
      "Check substrate moisture on a real job (target under 19% on wood)",
      "Mask windows, electrical, and finished surfaces on a live job",
      "Set up containment and ventilation for an interior spray",
      "Photograph before/after prep into the job's site docs",
    ],
    [
      "What is the maximum moisture content for wood substrate?",
      "What is the minimum substrate temperature for closed cell?",
      "What do you do if you find oil or grease on the surface?",
      "Name two things that must always be masked before spraying.",
    ],
  ),
  d(
    7,
    "Open cell technique",
    "Half-pound foam: gun distance, pass speed, lift thickness.",
    [
      "Hold correct gun distance and pass speed",
      "Apply open cell in proper lifts without sag or shrinkage",
      "Verify depth with a gauge",
    ],
    [
      "Read the Open Cell Spray Technique Academy module",
      "Spray practice passes on scrap sheathing",
      "Check your own depth with a gauge every 10 linear feet",
      "Have a crew lead grade your practice panel",
    ],
    [
      "What gun distance do you hold from the substrate?",
      "How thick is a typical open cell lift?",
      "Why do you spray bottom-up?",
      "What causes shrinkage in open cell foam?",
    ],
    "Open Cell Spray Technique",
  ),
  d(
    8,
    "Closed cell technique",
    "Two-pound foam: TDS-limited lifts (usually 1\"–2\"), cool-down time, higher pressure.",
    [
      "Apply closed cell in correct lifts per the product data sheet",
      "Respect cool-down time between passes",
      "Run higher pressures and temperatures safely",
    ],
    [
      "Read the Closed Cell Spray Technique Academy module",
      "Spray a multi-pass closed cell practice panel",
      "Time your cool-down between lifts",
      "Compare your panel against a crew lead's panel",
    ],
    [
      "Where do you find the maximum single lift thickness for the product you are spraying?",
      "How long do you wait between passes?",
      "Why is exceeding lift thickness a fire risk?",
      "What pressure range does closed cell need?",
    ],
    "Closed Cell Spray Technique",
  ),
  d(
    9,
    "Yield, board feet & waste control",
    "How the company makes or loses money on every set you spray.",
    [
      "Calculate board feet from area and thickness",
      "Understand theoretical vs actual yield per set",
      "Identify what kills yield on a job",
    ],
    [
      "Calculate board feet for a real job by hand, then check in the app",
      "Record actual set usage against a completed job",
      "Compare achieved yield to the product's theoretical yield",
      "List three waste sources you observed this week",
    ],
    [
      "How do you calculate board feet from square footage and inches?",
      "Roughly how many board feet does a closed cell set yield?",
      "Name two things that reduce yield on a cold morning.",
      "Why does over-application cost the company twice?",
    ],
  ),
  d(
    10,
    "Troubleshooting & final skills check",
    "Diagnose the common failures, then demonstrate everything you've learned.",
    [
      "Diagnose spray pattern and ratio problems",
      "Correct foam quality issues on the fly",
      "Demonstrate a full solo setup-to-shutdown cycle",
    ],
    [
      "Read the Troubleshooting Common Issues Academy module",
      "Diagnose three simulated faults with a crew lead",
      "Run a complete solo setup, spray, and shutdown under observation",
      "Complete the final AI comprehension check",
    ],
    [
      "Foam comes out soft and spongy — what is the likely cause?",
      "Foam is dark and crunchy — what do you check first?",
      "The gun is sputtering — what are the two most likely causes?",
      "The foam delaminated from the sheathing — why?",
      "Walk through your shutdown sequence from memory.",
    ],
    "Troubleshooting Common Issues",
  ),
];

export function dayById(id: string) {
  return APPRENTICE_PROGRAM.find((x) => x.id === id);
}

export function isDayTasksComplete(day: ApprenticeDay, rec: ApprenticeRecord) {
  return day.tasks.every((t) => rec.tasks?.[t.id]);
}

export function isDayComplete(day: ApprenticeDay, rec: ApprenticeRecord) {
  return isDayTasksComplete(day, rec) && !!rec.aiChecks?.[day.id]?.passed;
}

export function programProgress(rec: ApprenticeRecord) {
  const done = APPRENTICE_PROGRAM.filter((d) => isDayComplete(d, rec)).length;
  return { done, total: APPRENTICE_PROGRAM.length, pct: Math.round((done / APPRENTICE_PROGRAM.length) * 100) };
}

/** Which program day the apprentice should be on today, based on work days elapsed. */
export function currentDayNumber(rec: ApprenticeRecord, now = new Date()): number | null {
  if (!rec.startDate) return null;
  const start = new Date(`${rec.startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return null;
  let workDays = 1;
  const cursor = new Date(start);
  while (cursor < now) {
    cursor.setDate(cursor.getDate() + 1);
    if (cursor > now) break;
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) workDays += 1;
  }
  return Math.min(Math.max(workDays, 1), APPRENTICE_PROGRAM.length);
}

/** Target completion date = 10 work days from start. */
export function targetEndDate(startDate?: string): string | null {
  if (!startDate) return null;
  const cursor = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(cursor.getTime())) return null;
  let counted = 1;
  while (counted < APPRENTICE_PROGRAM.length) {
    cursor.setDate(cursor.getDate() + 1);
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) counted += 1;
  }
  return cursor.toISOString().slice(0, 10);
}

export function lastActivityAt(rec: ApprenticeRecord): number | null {
  const checkTimes = Object.values(rec.aiChecks ?? {})
    .map((c) => new Date(c.ts).getTime())
    .filter((n) => !Number.isNaN(n));
  if (!checkTimes.length) return null;
  return Math.max(...checkTimes);
}
