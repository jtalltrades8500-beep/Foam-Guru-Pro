export type TrainingModule = {
  id: string;
  title: string;
  description?: string;
  content?: string;
  videoUrl?: string;
  orderIndex: number;
};

/** Exact academy training library ported from the Foam Guru project. */
export const ACADEMY_MODULES: Omit<TrainingModule, "id" | "orderIndex">[] = [
  {
    title: "PPE & Safety Fundamentals",
    description: "Essential safety gear and protocols for spray foam work",
    content: `## Required PPE\n- **Full-face respirator** with organic vapor cartridges (OV/P100)\n- **Tyvek suit** or disposable coveralls\n- **Chemical-resistant gloves** (nitrile minimum)\n- **Safety goggles** under respirator\n- **Steel-toe boots**\n\n## Key Safety Rules\n1. Never spray without proper ventilation\n2. Keep a minimum 24-hour re-entry time for occupants\n3. Always have a spotter when working in confined spaces\n4. Check MSDS sheets for all chemicals on-site\n5. Maintain fire extinguisher within 25 feet of spray area`,
  },
  {
    title: "Equipment Setup & Daily Checks",
    description: "Pre-job equipment inspection and setup procedures",
    content: `## Daily Startup Checklist\n1. **Check chemical temperatures** — A-side and B-side drums should be conditioned to 70–80°F\n2. **Inspect hoses** for kinks, wear, or leaks\n3. **Test proportioner pressures** — verify balanced 1:1 ratio (A/B within ~100 psi)\n4. **Clean gun tip** and check spray pattern\n5. **Verify generator fuel** and oil levels\n\n## Proportioner Starting Points\nThese are common starting ranges, **not a spec** — your product's TDS and ambient conditions govern.\n\n| Foam Type | Pressure (PSI) | Hose / Primary Heat (°F) | Ratio |\n|-----------|----------------|--------------------------|-------|\n| Open Cell | 800–1200 | 110–125 | 1:1 |\n| Closed Cell | 1000–1500 | 120–140 | 1:1 |\n\n## End-of-Day Shutdown\n- Flush gun with solvent\n- Relieve pressure from hoses\n- Cap drum openings\n- Log chemical usage`,
  },
  {
    title: "Open Cell Spray Technique",
    description: "Proper application methods for open cell foam (0.5 lb)",
    content: `## Application Tips\n- Hold gun **12–18 inches** from substrate\n- Use smooth, overlapping passes\n- Apply in **3.5" lifts** (single pass for most applications)\n- Spray bottom-up to prevent sag\n\n## Common Mistakes\n- ❌ Spraying too thick in one pass (causes shrinkage)\n- ❌ Spraying in cold substrate (<40°F)\n- ❌ Inconsistent gun speed (causes uneven thickness)\n- ✅ Use depth gauges every 10 linear feet`,
  },
  {
    title: "Closed Cell Spray Technique",
    description: "Best practices for closed cell foam (2.0 lb) application",
    content: `## Key Differences from Open Cell\n- Apply in **1"–2" lifts** — confirm the max per-pass thickness on your product's TDS (many current closed-cell products allow 2")\n- Allow **10–15 minutes** between passes for cooling\n- Higher pressures required (typically 1000–1500 PSI)\n- Minimum substrate temp for closed cell is typically **50°F** — check the TDS\n- More critical to maintain proper temperature\n\n## Substrate Prep\n1. Surface must be clean, dry, and free of oil/grease\n2. Maximum moisture content: **19%** for wood\n3. Prime metal surfaces if needed\n\n## Yield Calculation\n- A contractor **55-gallon closed-cell set** yields roughly **4,000–5,000 board feet at 1"** (label/lab yield). At 2" thickness that covers ~2,000–2,500 sq ft.\n- Field yield of **85–90% of rated** is normal — never bid at label yield.\n- Small two-cylinder kits are rated by board feet, not weight: a "Froth-Pak 600" is ~600 bf at 1" (≈300 sq ft at 2"), not 600 lb.`,
  },
  {
    title: "Troubleshooting Common Issues",
    description: "How to diagnose and fix spray pattern, yield, and quality problems",
    content: `## Problem → Cause → Fix\n\n### Poor Spray Pattern\n- **Tailing/Fingers**: Dirty mix chamber → Clean or replace\n- **Sputtering**: Air in lines → Bleed lines, check fittings\n- **Off-ratio**: Pressure imbalance → Recalibrate proportioner\n\n### Foam Quality Issues\n- **Soft/spongy**: Off-ratio (too much B-side) → Check pressures\n- **Dark/crunchy**: Off-ratio (too much A-side) → Check pressures\n- **Shrinkage**: Over-applied thickness → Use proper lift sizes\n- **Slow rise**: Chemical too cold → Increase heat settings\n\n### Adhesion Problems\n- **Delamination**: Dirty or wet substrate → Clean and dry surface\n- **Fisheyes**: Oil/contaminant → Clean with solvent first`,
  },
  {
    title: "Attic & Crawl Space Best Practices",
    description: "Special considerations for insulating attics and crawl spaces",
    content: `## Attic Insulation\n- Spray the **roof deck** (not the attic floor) for conditioned attics\n- Ensure proper ventilation during spray\n- Check for knob-and-tube wiring — **do not spray over it**\n- Typical R-value target: **R-38 to R-49**\n\n## Crawl Space\n- Encapsulate with **closed cell** on walls and band joist\n- Install vapor barrier on ground\n- Address any standing water or drainage issues first\n- Minimum 2" closed cell on walls (R-13)\n\n## Code Requirements\n- Always check local building codes for required R-values\n- Thermal barriers may be required over exposed foam\n- Ignition barriers required in accessible areas`,
  },
];

export function seedAcademy(): TrainingModule[] {
  return ACADEMY_MODULES.map((m, i) => ({
    ...m,
    id: `train-${i + 1}`,
    orderIndex: i,
  }));
}

export function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([^&?\s]+)/);
  return match ? match[1] : null;
}
