export type LessonCategory =
  | "Safety"
  | "Chemicals"
  | "Equipment"
  | "Application"
  | "Building Science"
  | "Quality & Troubleshooting"
  | "Jobsite & Business";

export type Lesson = {
  id: string;
  num: number;
  title: string;
  category: LessonCategory;
  minutes: number;
  /** Narration script — plain sentences, read aloud verbatim. */
  script: string;
  /** Short takeaways shown as bullets. */
  keyPoints: string[];
};

export const LESSON_CATEGORIES: LessonCategory[] = [
  "Safety",
  "Chemicals",
  "Equipment",
  "Application",
  "Building Science",
  "Quality & Troubleshooting",
  "Jobsite & Business",
];

type Raw = Omit<Lesson, "id" | "num">;

const RAW: Raw[] = [
  // ── SAFETY (1–9) ───────────────────────────────────────────────
  {
    title: "Why Spray Foam Safety Comes First",
    category: "Safety",
    minutes: 4,
    script:
      "Spray polyurethane foam is made on site by mixing two reactive chemicals under high pressure and heat. That reaction is what makes foam such a good insulator, and it is also what makes it hazardous. During spraying, the A side releases isocyanate vapor and aerosol. Breathing it without protection can sensitize your lungs permanently. Once you are sensitized, even a tiny future exposure can trigger an asthma attack, and your spray foam career is over. This is not a scare story, it is the single most common way installers lose the trade. The rules that follow in this library exist because someone got hurt learning them the hard way. Treat your respirator like your seatbelt, never spray in an occupied space, and never let anyone walk into your spray zone without gear. Safety is not paperwork. It is the reason you can still work in twenty years.",
    keyPoints: [
      "A side isocyanate exposure can cause permanent lung sensitization",
      "Sensitization ends spray foam careers — it does not heal",
      "No one enters the spray zone without full PPE",
    ],
  },
  {
    title: "Full-Face Respirators and Cartridges",
    category: "Safety",
    minutes: 4,
    script:
      "A full-face air purifying respirator with organic vapor and P100 cartridges is the minimum for most interior spray work. The full face matters because isocyanate irritates your eyes and skin, not just your lungs. Cartridges have a service life. OSHA does not publish a single number here — it requires your employer to write a change schedule based on breakthrough time for the chemical and the conditions. Eight hours of spray time is the common default that schedule lands on, and you change sooner if you smell or taste anything through the mask. Write the date on the cartridge with a marker the moment you open it. Before every job, do a seal check: cover the inhalation ports, breathe in, and the mask should pull against your face and hold. Cover the exhalation port and breathe out gently, the mask should balloon slightly. Facial hair breaks the seal. A beard means the mask does not work, and no amount of tightening straps fixes it. For high-volume spraying in tight spaces, step up to a supplied-air respirator.",
    keyPoints: [
      "Full-face APR with OV/P100 cartridges is the interior minimum",
      "OSHA requires a written change schedule; ~8 spray hours is the common default — date every cartridge",
      "Facial hair defeats the seal — no beard, no exceptions",
    ],
  },
  {
    title: "Supplied Air and When You Need It",
    category: "Safety",
    minutes: 4,
    script:
      "A cartridge respirator filters the air around you. A supplied air respirator gives you clean air from outside the work area. Use supplied air when you are spraying large volumes, working in an attic or crawl space with no ventilation, or spraying for hours at a stretch. The intake for the air pump has to sit in genuinely clean air, upwind and well away from the rig exhaust and the generator. Carbon monoxide from a generator getting pulled into your air line is a real accident that happens. Check hose connections before every use, keep the hose out of traffic paths where it can be pinched or driven over, and know how long your escape supply lasts if the pump quits. Supplied air costs more and takes setup time. On big enclosed jobs it is the difference between a safe day and a hospital visit.",
    keyPoints: [
      "Supplied air for high volume, confined, or long-duration spraying",
      "Place the air intake upwind, far from generator and rig exhaust",
      "Verify connections and escape time before you start",
    ],
  },
  {
    title: "Skin, Eye, and Clothing Protection",
    category: "Safety",
    minutes: 3,
    script:
      "Isocyanate can sensitize you through your skin, not just your lungs. Cover everything. A disposable coverall with a hood, taped at the wrists and ankles, is standard. Nitrile gloves are the minimum, and heavier chemical resistant gloves are better when you are handling drums or clearing the gun. Never use latex, it fails fast against these chemicals. If you are wearing a half mask instead of a full face, you need sealed goggles, not safety glasses. Fresh foam on skin should be wiped off immediately with a dry rag first, then washed with soap and water. Do not use solvent on your skin. If chemical gets in your eye, flush for fifteen minutes and get medical attention. Take the suit off before you get in the truck, and never wear contaminated clothing home to your family.",
    keyPoints: [
      "Hooded coveralls taped at wrists and ankles, nitrile or better gloves",
      "Wipe fresh foam off skin dry first, then soap and water — no solvent",
      "Eye contact means fifteen minutes of flushing and medical attention",
    ],
  },
  {
    title: "Ventilation and Re-Entry Times",
    category: "Safety",
    minutes: 4,
    script:
      "Ventilation does two jobs: it protects you while you spray, and it clears the building so it is safe for occupants afterward. Set up mechanical exhaust that pulls air out of the spray area and pushes it outdoors, away from doors, windows, and neighbors. Aim for a negative pressure in the work zone so vapor does not migrate into the rest of the house. Keep the exhaust running during spraying and for the manufacturer's specified period after. Twenty-four hours is the common re-entry guideline for occupants, but the number comes from the product data sheet, not from habit. Post signs at every entry. Tell the homeowner the timeline in writing before you start, because a family walking back in early is the complaint that turns into a lawsuit. If the HVAC system runs during spraying, you will contaminate every duct in the house — shut it down and seal the returns.",
    keyPoints: [
      "Exhaust to outdoors and keep the work zone at negative pressure",
      "Follow the product data sheet re-entry time, commonly 24 hours",
      "Shut down and seal HVAC before spraying",
    ],
  },
  {
    title: "Fire Safety on the Rig and Jobsite",
    category: "Safety",
    minutes: 3,
    script:
      "Cured spray foam is combustible, and uncured foam plus solvent vapor is worse. Keep an ABC fire extinguisher within twenty-five feet of the spray area and another on the rig. Foam generates heat as it cures. Spraying too thick in one pass can build enough internal heat to scorch, smolder, and in extreme cases ignite hours after the crew leaves. That is the number one cause of spray foam fires, and it is entirely preventable by respecting lift thickness. Keep hot work away from the area — no torches, no grinders, no welding near fresh foam. Watch for recessed can lights and knob and tube wiring buried in foam. Store solvent in approved containers, never in an open bucket, and keep rags in a sealed metal can. Before you leave, walk the space and feel for hot spots.",
    keyPoints: [
      "Extinguisher within 25 feet of spray, another on the rig",
      "Over-thick lifts build exothermic heat and can smolder or ignite",
      "No hot work near fresh foam, walk the space for hot spots before leaving",
    ],
  },
  {
    title: "Confined Space Awareness",
    category: "Safety",
    minutes: 4,
    script:
      "Crawl spaces, attics, tanks, and tight rim joist runs are confined spaces. They have limited entry and exit, poor natural ventilation, and vapor collects in them. Never work one alone. You need a spotter outside who can see or hear you and who knows how to get you out and who to call. Agree on a check-in interval before you go in. Bring forced ventilation, not just a fan pointed at the hole. Run lighting on low voltage or well-protected cords, and watch for oxygen displacement where blowing agent settles low. Heat is the other killer: a Louisiana attic in July can hit a hundred and forty degrees, and in a suit and respirator you can cook yourself in twenty minutes. Rotate crew, drink water constantly, and schedule attic work for early morning.",
    keyPoints: [
      "Never enter a confined space without a spotter and a check-in plan",
      "Force ventilation into and out of the space, not just a fan at the opening",
      "Heat stress in suits is a real hazard — rotate, hydrate, work early",
    ],
  },
  {
    title: "Heat Stress in the Gulf South",
    category: "Safety",
    minutes: 3,
    script:
      "In Louisiana, heat is a bigger day to day threat than chemicals. A sealed suit blocks evaporation, so your body cannot cool itself the normal way. Learn the progression. Heat cramps and heavy sweating come first. Heat exhaustion follows: cool clammy skin, dizziness, nausea, a fast weak pulse. If you see that, get the person out, get the suit off, cool them, and give fluids. Heat stroke is the emergency: hot dry skin, confusion, no sweating. Call nine one one immediately and cool them aggressively while you wait. Prevention is simple and it works. Drink water before you feel thirsty, about a cup every fifteen to twenty minutes. Rotate the sprayer out of the attic on a timer. Start at daylight. Keep a cooler with ice and electrolytes on every truck. Nobody gets a medal for pushing through.",
    keyPoints: [
      "Suits block evaporative cooling — heat builds fast",
      "Heat exhaustion: cool clammy skin, dizziness. Heat stroke: hot dry skin, confusion — call 911",
      "A cup of water every 15–20 minutes, timed rotations, early starts",
    ],
  },
  {
    title: "Safety Data Sheets and Emergency Response",
    category: "Safety",
    minutes: 3,
    script:
      "Every chemical on your truck has a safety data sheet, and the sheets have to be on site and accessible, not filed at the shop. Know sections two, four, seven, and eight cold: hazards, first aid, handling and storage, and exposure controls. When something goes wrong, you will not have time to read sixteen sections. Have an emergency plan for every job: the site address written down, the nearest hospital, who calls, and where the spill kit is. For a small A side spill, use a neutralizer of water, detergent, and ammonia per the sheet, absorb, and bag it. For a B side spill, absorb and contain. Never seal contaminated material in a tight container immediately, because the reaction can generate gas and pressure. Report every incident, even the small ones, so you can fix the cause.",
    keyPoints: [
      "SDS must be on site — know hazards, first aid, handling, exposure controls",
      "Written emergency plan with the site address and nearest hospital",
      "Do not seal reacting spill waste in a tight container",
    ],
  },

  // ── CHEMICALS (10–17) ──────────────────────────────────────────
  {
    title: "A Side and B Side Explained",
    category: "Chemicals",
    minutes: 4,
    script:
      "Spray foam is a two-component system. The A side is the isocyanate, usually polymeric MDI. It is the same in almost every product and it is the health hazard. The B side is the resin blend, and it is where the manufacturer does all the formulating: polyols, catalysts, surfactants, flame retardants, and blowing agent. When the two meet in the gun's mix chamber at roughly a one to one volume ratio, they react and expand. Because the B side carries the catalysts and blowing agent, it is the more temperamental of the two. It settles, its blowing agent can flash off, and it goes out of spec with age and temperature. That is why B side gets mixed and A side usually does not. Understanding which side is which turns troubleshooting from guesswork into logic: if the foam is soft and spongy you are rich on B, if it is dark, brittle, and crunchy you are rich on A.",
    keyPoints: [
      "A side = isocyanate (MDI), the health hazard, roughly universal",
      "B side = resin with catalysts, surfactants, flame retardant, blowing agent",
      "Soft and spongy = B rich. Dark and crunchy = A rich",
    ],
  },
  {
    title: "Open Cell Versus Closed Cell",
    category: "Chemicals",
    minutes: 5,
    script:
      "Open cell foam is a half pound per cubic foot product. The cells are broken and connected, so it is soft, it is vapor permeable, and it costs less per board foot. It gives about R three point five to R four per inch. It is excellent for interior walls, attic roof decks in mixed climates, and sound control. Closed cell is a two pound product. The cells are sealed and full of blowing agent, so it is rigid, it is a vapor retarder at about two inches, it adds structural racking strength, and it rejects bulk water. It gives about R six to R seven per inch. On the Gulf Coast, closed cell is the answer for crawl spaces, rim joists, metal buildings, flood-prone areas, and anywhere you want hurricane uplift resistance. Open cell is the value play for interior sound and for attic decks where you want to see a roof leak instead of hiding it. Pick by assembly, not by habit.",
    keyPoints: [
      "Open cell: 0.5 lb, R-3.5 to R-4/inch, vapor open, cheaper, great for sound",
      "Closed cell: 2.0 lb, R-6 to R-7/inch, vapor retarder, adds strength, rejects water",
      "Gulf Coast crawl spaces, rim joists, and metal buildings favor closed cell",
    ],
  },
  {
    title: "Blowing Agents and Why They Changed",
    category: "Chemicals",
    minutes: 4,
    script:
      "Closed cell foam gets its R value from the gas trapped in the cells. That gas is the blowing agent. The industry has moved through generations of them: HCFC, then HFC like 245fa, and now HFO blowing agents driven by global warming potential regulations. HFO products spray a little differently. They tend to be more sensitive to temperature, they can have a different rise profile, and yield can shift if your drum temperature is off. Do not assume the settings from your old 245fa product carry over. Open cell foam is water blown, meaning the water in the B side reacts with the isocyanate to make carbon dioxide, which is what expands the foam. That is why open cell is more forgiving on temperature but far more sensitive to moisture in the substrate. Know which blowing agent your product uses, because it drives your heat, your lift thickness, and your yield.",
    keyPoints: [
      "Closed cell R value comes from the trapped blowing agent gas",
      "HFO products are temperature-sensitive — do not reuse old 245fa settings",
      "Open cell is water blown, so substrate moisture matters more",
    ],
  },
  {
    title: "Chemical Storage and Conditioning",
    category: "Chemicals",
    minutes: 4,
    script:
      "Store drums between sixty and eighty degrees Fahrenheit, upright, off the ground, out of direct sun, and away from moisture. Cold chemical is the most common cause of a bad first hour on site. If drums sat overnight at forty degrees, the proportioner heaters cannot fix that in fifteen minutes — the heat only touches the fluid moving through the hose, not the mass in the barrel. Plan conditioning: a heated trailer, drum blankets, or bringing sets inside the night before. On the other end, chemical stored above ninety degrees ages fast and the B side can lose blowing agent. Watch shelf life, usually six months to a year, and rotate stock first in first out. Keep A side drums sealed tight, because MDI reacts with humidity and forms crystals and crust that will plug your filters and your pump.",
    keyPoints: [
      "Store 60–80°F, upright, off the ground, out of sun and moisture",
      "Heaters cannot fix a cold drum — condition chemical overnight",
      "A side reacts with humidity, keep it sealed. Rotate stock FIFO",
    ],
  },
  {
    title: "Mixing the B Side Properly",
    category: "Chemicals",
    minutes: 3,
    script:
      "The B side is a blend, and the heavy components settle. If you spray straight from an unmixed drum, the first foam is off spec and so is the last. Mix every B drum before you spray, using a drum mixer or a paddle on a slow drill, for the time the manufacturer specifies, usually five to fifteen minutes. Mix slowly and keep the paddle below the surface. If you whip air into the resin you will get bubbles, inconsistent rise, and pinholes. Do not mix the A side unless the manufacturer explicitly tells you to. If a drum has sat for months, mix it longer and inspect for separation or a skin on top. If you see crystals in the A side or the B side looks like it has split into layers that will not recombine, do not spray it, call your supplier.",
    keyPoints: [
      "Mix every B drum before spraying, 5–15 minutes per the manufacturer",
      "Mix slowly below the surface — whipped air causes bubbles and pinholes",
      "Never mix A side unless told to. Crystals or permanent separation means reject the drum",
    ],
  },
  {
    title: "Reading a Technical Data Sheet",
    category: "Chemicals",
    minutes: 4,
    script:
      "The technical data sheet is your instruction manual and it is legally what you are held to. Find these numbers before you unroll a hose. Processing temperatures: A side, B side, and hose. Processing pressure range. Mix ratio, almost always one to one by volume. Maximum lift thickness per pass. Minimum and maximum substrate temperature. Cream time, gel time, and tack free time, which tell you how fast the foam is working. Minimum cooling time between passes. Yield, usually expressed in board feet per set at a stated thickness. And re-entry time. Write the key numbers on a card and tape it inside the rig door. When something goes wrong on site, the first question is always: what does the data sheet say the settings should be, and what are they actually reading right now? Everything else is guessing.",
    keyPoints: [
      "Pull temps, pressure, ratio, max lift, substrate limits, and yield before you spray",
      "Cream, gel, and tack free times tell you how fast the chemistry is moving",
      "Tape the key numbers inside the rig door for on-site troubleshooting",
    ],
  },
  {
    title: "Shelf Life, Lot Numbers, and Traceability",
    category: "Chemicals",
    minutes: 3,
    script:
      "Every set has a lot number, and that number is your protection. Log it against the job before you spray: product, lot, date received, and where it went. If a customer calls in eighteen months with a foam odor complaint or a shrinkage claim, the lot number is how you and the manufacturer figure out whether it was the chemical or the install. Without it, the claim lands on you. Check the manufacture date on arrival, not the day you open it. Most products give six to twelve months from manufacture when stored correctly. Expired chemical is not automatically garbage, but you spray it at your own risk and the warranty may not follow it. Photograph the drum labels on delivery. It takes ten seconds and it has saved a lot of contractors a lot of money.",
    keyPoints: [
      "Log product, lot number, date, and job for every set you spray",
      "Check manufacture date on arrival; typical shelf life is 6–12 months",
      "Photograph drum labels at delivery for warranty and claim protection",
    ],
  },
  {
    title: "Disposal of Drums and Waste",
    category: "Chemicals",
    minutes: 3,
    script:
      "Empty is a legal term, not a guess. Drums must be drained to the point where no more material flows in the position they are stored. A side residue should be neutralized before the drum goes anywhere, using the decontamination solution from the safety data sheet, typically water with detergent and ammonia, left to react with the bung open so gas can escape. Never seal a drum right after neutralizing, pressure will build. Cured foam waste is generally non-hazardous solid waste, but partially cured or liquid waste is not, and local rules vary. Never pour anything down a drain, into a ditch, or on the ground — in Louisiana that is a wetlands issue and the fines are serious. Keep drum returns, empties, and cured scrap separated on the trailer so nothing gets mixed up at the end of a long day.",
    keyPoints: [
      "Neutralize A side residue per the SDS and leave the bung open while it reacts",
      "Cured foam scrap is typically solid waste; liquid or partial-cure waste is not",
      "Never pour any component on the ground or into a drain",
    ],
  },

  // ── EQUIPMENT (18–28) ──────────────────────────────────────────
  {
    title: "Anatomy of a Spray Rig",
    category: "Equipment",
    minutes: 4,
    script:
      "Walk your rig front to back and know every piece. The generator powers everything, and it needs to be sized with headroom because the proportioner heaters and the compressor draw hard at startup. The air compressor drives the transfer pumps and the gun's air purge. Transfer pumps pull A and B from the drums to the proportioner. The proportioner is the heart: it meters both sides at a one to one ratio, pressurizes them, and pre-heats them. Heated hose carries the chemical to the gun and holds temperature over the run. The gun mixes A and B at the tip, impinging the two streams together at high pressure. Then there are filters, on the pump inlets and often on the proportioner, plus the drum heaters or blankets. Every problem you will ever chase lives in one of those boxes. Knowing the order that fluid travels through them is how you find it fast.",
    keyPoints: [
      "Flow path: drums → transfer pumps → proportioner → heated hose → gun",
      "Generator needs headroom for heater and compressor startup draw",
      "Trace problems in flow order instead of guessing",
    ],
  },
  {
    title: "How a Proportioner Works",
    category: "Equipment",
    minutes: 4,
    script:
      "A proportioner does three things at once: it meters, it pressurizes, and it heats. Most rigs use a hydraulic or electric driven pump with two linked cylinders so that every stroke moves the same volume of A and B, giving you the one to one ratio mechanically. Primary heaters bring each side up to the target temperature, and the hose heater holds it. You will see two pressure gauges, one per side, and they should track together. A steady difference between them is a warning. The pump also has an air motor or drive that cycles, and the cycle rate tells you flow. If it is cycling fast with no spray, you have a leak or a stuck check valve. Learn where the pressure relief and the recirculation valves are, and learn to read the display: setpoint temperature versus actual temperature are different numbers, and only the actual matters.",
    keyPoints: [
      "Proportioner meters 1:1, pressurizes, and pre-heats both sides",
      "A and B gauges should track together — a steady gap is a warning",
      "Read actual temperature, not setpoint",
    ],
  },
  {
    title: "Daily Startup Checklist",
    category: "Equipment",
    minutes: 4,
    script:
      "Run this the same way every morning and most bad days never happen. Check generator fuel, oil, and coolant. Check compressor oil and drain the water from the tank. Look at drum levels for both sides and confirm they match up with the job ahead. Verify chemical temperature in the drums, not just on the display. Power the proportioner and let it come to temperature. That takes fifteen to thirty minutes, so start it before you unload. While it heats, walk the hose looking for kinks, abrasion, flat spots, and leaks at the fittings. Check the transfer pump filters and clean the gun tip and screens. Confirm both pressure gauges rise together and hold. Then do a test shot into a bucket or a scrap board and look at the pattern and the foam before you point it at a customer's house. That test shot has saved more jobs than any tool on the truck.",
    keyPoints: [
      "Generator, compressor, drum levels, and actual drum temperature first",
      "Power up and heat 15–30 minutes while you inspect hose and filters",
      "Always test shot to scrap and inspect the foam before spraying the job",
    ],
  },
  {
    title: "Temperature Settings: Drum, Primary, Hose",
    category: "Equipment",
    minutes: 5,
    script:
      "Three temperatures matter, and they are not the same thing. Drum temperature is the bulk chemical in the barrel, and it should sit between seventy and eighty degrees. Primary heater temperature is what the proportioner brings each side to before the hose, and typical ranges are around one hundred and ten to one hundred and twenty degrees for open cell and one hundred and twenty to one hundred and thirty for closed cell. Hose temperature holds the chemical at that value out to the gun, and it is usually set at or just below the primary. Some products want the A side a few degrees higher than the B side because MDI is more viscous when cool. Your data sheet is the authority, and ambient conditions shift the answer: in a cold shop you run at the top of the range, in a hot Louisiana attic you back off so the foam does not gel before it lays out. Change one variable at a time and write down what you did.",
    keyPoints: [
      "Drum 70–80°F; primary roughly 110–120°F open cell, 120–130°F closed cell",
      "Hose holds at or slightly below primary; A may run hotter than B",
      "Adjust for ambient conditions, one variable at a time, and log the change",
    ],
  },
  {
    title: "Pressure Settings and Balance",
    category: "Equipment",
    minutes: 4,
    script:
      "Pressure does the mixing. The two streams collide inside the mix chamber, and if there is not enough pressure they do not truly impinge, they just blend badly. Open cell typically runs eight hundred to a thousand PSI, closed cell one thousand to twelve hundred, but follow the data sheet. What matters as much as the number is the balance between the two gauges. A gap of more than about a hundred to two hundred PSI between A and B, held steady, means one side is restricted: a plugged filter, a dirty screen, a cold viscous fluid, or a failing check valve. Watch the gauges while you pull the trigger. A little dip on both sides when you start spraying is normal. One side dropping much harder than the other is your problem side. Never chase a bad pattern by cranking pressure without checking balance first.",
    keyPoints: [
      "Typical: 800–1000 PSI open cell, 1000–1200 closed cell — confirm on the data sheet",
      "A steady imbalance over ~100–200 PSI means one side is restricted",
      "Watch both gauges under trigger, not at rest",
    ],
  },
  {
    title: "Heated Hose Care",
    category: "Equipment",
    minutes: 3,
    script:
      "Heated hose is expensive and it is the part crews destroy fastest. Never kink it, never drive over it, and never drag it across a sharp roof edge or a nail plate. Coil it in wide loops, not tight figure eights that twist the internal heating element. When you run a scuff jumper hose at the gun end, you protect the expensive main line. Watch for hot spots or cold spots along the run — a section that never comes up to temperature usually means a broken heating element or a bad RTD sensor, and it will show up as inconsistent foam far more often than crews realize. Check the fittings for weeping every morning. When you store the rig cold, drain or protect per the manual. And know your hose length, because a longer run means more heat loss and different pressure at the gun than at the machine.",
    keyPoints: [
      "No kinks, no traffic, no sharp edges — coil in wide loops",
      "A cold section usually means a failed heating element or RTD sensor",
      "Longer hose means more heat loss and lower pressure at the gun",
    ],
  },
  {
    title: "The Spray Gun: Types and Mix Chambers",
    category: "Equipment",
    minutes: 4,
    script:
      "Most crews run an air purge gun, where a blast of compressed air clears the mix chamber every time you release the trigger. Mechanical purge guns use a rod instead. Either way, the mix chamber is where the job happens, and it comes in sizes. A smaller chamber gives lower output and a tighter pattern, good for detail work, rim joists, and tight cavities. A larger chamber gives higher output and a wider fan for open deck and wall work. Matching chamber size to the work is the difference between a fast clean day and fighting the gun. Keep a set of spare chambers, side seals, and o-rings on the truck. When output drops or the pattern goes ragged, the chamber and the tip are the first things to look at, long before you touch the proportioner settings.",
    keyPoints: [
      "Air purge clears the chamber on trigger release; keep the air on",
      "Small chamber = detail work, large chamber = open deck and wall production",
      "Carry spare chambers, seals, and o-rings — check them before adjusting the machine",
    ],
  },
  {
    title: "Gun Cleaning and Rebuild",
    category: "Equipment",
    minutes: 4,
    script:
      "Clean the gun every single day, not when it starts acting up. At the end of the day, relieve pressure, remove the mix chamber and the tip, and clean them with the proper solvent and the drill bits sized for the ports. Use the reamer on the mix chamber ports gently — oversizing a port changes your ratio at the tip. Inspect the side seals and o-rings for swelling or cuts and replace anything questionable, they cost a few dollars and a plugged gun costs you a morning. Lubricate with the manufacturer's grease, not whatever is in the toolbox, because the wrong lubricant reacts with the chemical. Keep a fully assembled spare gun ready to go. When a gun fails at ten in the morning on a five thousand square foot deck, swapping guns and cleaning the failed one at lunch keeps the job on schedule.",
    keyPoints: [
      "Daily: relieve pressure, pull chamber and tip, clean ports with the correct bits",
      "Replace seals and o-rings freely; use only the manufacturer's lubricant",
      "Keep a fully assembled spare gun on the truck",
    ],
  },
  {
    title: "Filters, Screens, and Strainers",
    category: "Equipment",
    minutes: 3,
    script:
      "Filters are the cheapest insurance on the rig and the most neglected. There are inlet strainers at the transfer pumps, y-strainers at the proportioner on each side, and screens in the gun. A partially plugged A side filter is the single most common cause of an off-ratio, dark, crunchy foam, and crews chase it for hours by changing temperatures. Check and clean filters daily on a production rig, and always when the pressure gauges start drifting apart. When you pull a filter, look at what came out of it. Crystals on the A side mean moisture got into the drum. Sludge on the B side means settled filler or an old drum. That debris is telling you where the real problem is. Keep spare filter elements in stock so nobody is tempted to run without one.",
    keyPoints: [
      "Plugged A side filter is the top cause of off-ratio dark crunchy foam",
      "Clean daily on production rigs and any time the gauges drift apart",
      "Read the debris: A side crystals mean moisture, B side sludge means settling or age",
    ],
  },
  {
    title: "Generator and Compressor Maintenance",
    category: "Equipment",
    minutes: 3,
    script:
      "The generator is the most common reason a crew goes home early. Change oil on hours, not on months, and keep a log on the door. Keep the air filter clean, especially on dusty sites and gravel roads. Watch voltage under load — a generator sagging under the heaters will make the proportioner behave strangely and you will blame the chemical. Never run it inside a trailer or an enclosed space, carbon monoxide kills fast, and keep the exhaust far from any air intake. For the compressor, drain the tank every day because water in the air line reaches the gun, and water plus isocyanate equals a plugged mix chamber. Check the oil, check for belt wear, and keep the intake filter clean. Both machines are boring right up until the moment they cost you a full day of labor.",
    keyPoints: [
      "Service generator on run hours; watch for voltage sag under heater load",
      "Never run a generator enclosed, keep exhaust away from air intakes",
      "Drain the compressor tank daily — water in the air line plugs the gun",
    ],
  },
  {
    title: "End of Day Shutdown Procedure",
    category: "Equipment",
    minutes: 3,
    script:
      "Shutdown in the same order every day. Park the gun: trigger off, purge with air, then remove and clean the mix chamber and tip, and store the chamber in the correct solvent or grease per the manufacturer. Relieve pressure from both sides of the system through the recirculation or relief valves before you touch a fitting — high pressure chemical injection injuries are a genuine hospital trip. Turn the heaters off and let the hose cool. Cap the drums so A side does not pull humidity overnight. Shut down the compressor and drain it. Fuel the generator so morning is not a gas station trip. Then log the day: gallons of A and B used, board feet sprayed, lot numbers, and anything that acted up. That log is your yield data, your maintenance history, and your evidence if a claim ever shows up.",
    keyPoints: [
      "Purge and clean the gun, then relieve system pressure before touching fittings",
      "Cap drums, drain the compressor, fuel the generator for morning",
      "Log gallons, board feet, lot numbers, and any equipment issues",
    ],
  },

  // ── APPLICATION (29–40) ────────────────────────────────────────
  {
    title: "Substrate Preparation",
    category: "Application",
    minutes: 4,
    script:
      "Foam only sticks to what it can grab. The surface has to be clean, dry, structurally sound, and free of oil, grease, dust, and loose material. Check moisture: wood should be under about nineteen percent, and a cheap pin meter pays for itself the first time it stops you from spraying a wet deck. Substrate temperature matters as much as air temperature — foam sprayed on a forty degree surface will not adhere or rise correctly even if the room is warm. Sweep or blow the surface. Dusty framing is the hidden cause of a lot of delamination. Metal usually needs to be clean and sometimes primed. Never spray over anything that will move later, like loose sheathing, or anything that hides a defect you should be reporting, like an active leak or rotted framing. Take photos of the prepped surface. That is your proof.",
    keyPoints: [
      "Clean, dry, sound substrate — wood under about 19% moisture",
      "Substrate temperature matters independently of air temperature",
      "Photograph the prepped surface before you spray",
    ],
  },
  {
    title: "Masking, Containment, and Overspray Control",
    category: "Application",
    minutes: 4,
    script:
      "Overspray damage is the most common callback in this business, and every bit of it is preventable with an hour of prep. Mask windows, doors, electrical panels, HVAC registers, plumbing cleanouts, and anything with a finish. Poly sheeting and painter's tape on hard surfaces, and remember tape does not stick to dust so wipe first. Build containment walls to keep the mist inside the work zone, and hang plastic at doorways with a zipper. Outside, watch the wind: fine overspray travels farther than you think and it will land on the neighbor's car. Cover vehicles, including your own. Cover the floor, and cover the path you walk, because you will track uncured resin through the house. Walk the space with the homeowner before you mask and agree on what is getting protected. Photograph it. That five minute conversation kills most disputes before they exist.",
    keyPoints: [
      "Mask windows, panels, registers, and anything finished; wipe dust before taping",
      "Build containment and control doorways; watch wind for exterior overspray",
      "Walk and photograph the masking with the customer before you spray",
    ],
  },
  {
    title: "Gun Technique: Distance, Angle, and Speed",
    category: "Application",
    minutes: 5,
    script:
      "Good foam is mostly wrist. Hold the gun roughly twelve to eighteen inches from the substrate and keep that distance constant as you move. Too close and you trap heat and get a dense wet spot, too far and the foam starts reacting in the air and lands dry, giving you poor adhesion and a rough surface. Keep the gun perpendicular to the surface, not angled, because an angled gun lays a wedge. Move at a steady speed with overlapping passes, each pass covering about half the previous one. The most common beginner mistake is stopping the hand while the trigger is still on, which dumps a thick spot that will scorch or shrink. Spray bottom to top on walls so each pass supports the one before it. Practice on scrap until your passes look like an even blanket, then check yourself with a depth gauge every ten feet.",
    keyPoints: [
      "12–18 inches, perpendicular, constant distance, steady speed",
      "Overlap each pass about half, spray bottom to top on walls",
      "Never stop the hand with the trigger on — that is where scorch and shrink start",
    ],
  },
  {
    title: "Lift Thickness and Pass Control",
    category: "Application",
    minutes: 4,
    script:
      "Lift thickness is a safety rule, not a preference. For closed cell, the maximum single pass is set by the product data sheet: most current products fall between one inch and two inches per lift, with ten to fifteen minutes of cooling between passes so the exotherm can dissipate. Some older or higher density formulations cap at one inch, so never carry settings from one product to the next. Push past the published max and you get scorching in the core, poor adhesion between layers, shrinkage, and in the worst case a fire hours later. Open cell is different: it is water blown and it dissipates heat as it expands, so most products allow a full three and a half to five inch lift in a single pass, and some open cell actually performs worse in thin repeated layers. Know which product is in the gun. When you need six inches of closed cell in a crawl space, that is three to six passes plus cooling time, and it has to be in your labor estimate. Rushing lifts is where new crews get hurt and where warranty claims come from.",
    keyPoints: [
      "Closed cell: 1–2 inches per lift depending on the product TDS, 10–15 minutes cooling between passes",
      "Open cell: typically one full 3.5–5 inch lift, per the data sheet",
      "Build cooling time into the schedule and the estimate",
    ],
  },
  {
    title: "Spraying Wall Cavities",
    category: "Application",
    minutes: 4,
    script:
      "Wall cavities are production work and rhythm is everything. Start at the bottom of the stud bay and work up in even passes, filling the corners first so you do not leave voids behind the foam face. Do not overfill: you want the foam slightly proud of the stud face so it can be trimmed flush, not ballooning three inches out where you waste chemical and create hours of scraping. Watch for electrical boxes, wires, and plumbing. Foam around them carefully rather than burying them, and never bury a junction box. In an exterior wall, the goal is a continuous air seal, so get into the top and bottom plates, the corners, and around every window and door rough opening. A wall that is ninety five percent full with a void at the top plate performs like a wall with a hole in it. Slow down at the details, speed up on the field.",
    keyPoints: [
      "Bottom up, corners first, slightly proud of the studs for trimming",
      "Never bury junction boxes; foam carefully around wiring and plumbing",
      "Air sealing top plates, corners, and rough openings is where performance lives",
    ],
  },
  {
    title: "Attic Roof Decks",
    category: "Application",
    minutes: 5,
    script:
      "Spraying the roof deck creates a conditioned, unvented attic and brings the HVAC and ducts inside the thermal envelope. That is a huge performance win in Louisiana, where attic temperatures and leaky ducts waste enormous energy. When you spray the deck, you must also seal the gable ends and the eaves, and you must block or remove the soffit vents, because a half sealed attic is worse than a vented one. Start at the ridge and work down, or work in sections you can reach safely, and never step between joists. Check for knob and tube wiring and do not bury it. Watch for existing roof leaks and stains before you cover them: photograph them and tell the owner in writing, because once foam is on the deck a leak is much harder to trace. Confirm local code on unvented attic assemblies and on ignition barrier requirements before you quote it.",
    keyPoints: [
      "Unvented attic requires sealing gables and eaves and closing soffit vents",
      "Photograph and report existing leaks and stains before covering the deck",
      "Never bury knob and tube; confirm code on unvented assemblies and ignition barrier",
    ],
  },
  {
    title: "Crawl Spaces and Encapsulation",
    category: "Application",
    minutes: 5,
    script:
      "On the Gulf Coast, the crawl space is usually the wettest, nastiest part of the building and the biggest source of moisture in the house. Encapsulation means closed cell on the foundation walls and the rim joist, plus a heavy vapor barrier on the ground lapped up the walls and sealed. Two inches of closed cell on the walls gets you roughly R thirteen and a vapor retarder in one shot. Before any foam goes on, solve the water. Standing water, a failed grade, a leaking supply line, or a missing gutter has to be fixed first, because foam over a wet problem hides it and accelerates rot. Check for termite inspection strips required by many Southern jurisdictions — you often must leave three inches of exposed foundation. Watch for gas lines, sump equipment, and combustion appliances that need make-up air. And bring real ventilation, because vapor pools low in a crawl.",
    keyPoints: [
      "Closed cell on walls and rim joist plus a sealed ground vapor barrier",
      "Fix water intrusion and grading before you foam, never over it",
      "Respect termite inspection gaps and combustion appliance air requirements",
    ],
  },
  {
    title: "Rim Joists and Band Boards",
    category: "Application",
    minutes: 3,
    script:
      "The rim joist is the highest value square footage in the whole building. It is a thin piece of wood between conditioned space and outdoors, it leaks air badly, and it is prone to condensation in every climate. Two to three inches of closed cell there stops air, stops vapor, and stops the rot that shows up twenty years later. It is detail work, so run a smaller mix chamber and take your time. Get the top of the foundation wall, the sill plate, the rim board, and the joist ends. Watch for wiring, dryer vents, and gas lines passing through. Because it is a small area with lots of edges, this is where over-application is easy: keep to one inch lifts and let it cool. On a retrofit, this single detail often produces the most noticeable comfort improvement the homeowner will report.",
    keyPoints: [
      "2–3 inches of closed cell air seals and stops condensation at the rim",
      "Small mix chamber, cover sill plate, rim board, and joist ends",
      "Still respect 1 inch lifts even though the area is small",
    ],
  },
  {
    title: "Metal Buildings and Pole Barns",
    category: "Application",
    minutes: 4,
    script:
      "Metal buildings are closed cell work almost every time, because you need the vapor control and the adhesion. The metal skin is a condensing surface: warm humid Louisiana air hitting cold steel drips like a faucet, and the only real fix is adhered closed cell foam with no air gap behind it. Prep matters more than usual. New steel often carries a mill oil film that must come off or the foam will not stick, so degrease and test adhesion on a small area first. Metal moves a lot with temperature, so check that the product tolerates the substrate temperature range, and start early before the panels are baking. Purlins and girts create a pattern of thermal bridges, so plan to cover them rather than spraying only between them. And be careful about thickness on the underside of the roof, because adhesion plus weight is the failure mode.",
    keyPoints: [
      "Closed cell adhered directly to steel eliminates the condensing surface",
      "Degrease mill oil and test adhesion before committing",
      "Cover purlins and girts to break thermal bridges; watch substrate temperature swings",
    ],
  },
  {
    title: "Trimming, Scraping, and Cleanup",
    category: "Application",
    minutes: 3,
    script:
      "Trimming is part of the install, not an afterthought. Foam sprayed slightly proud of the framing gets cut flush with a bow saw, a foam scraper, or a powered planer once it is tack free but not fully hardened — usually within the first hour is much easier than the next day. Cut flush so drywall lies flat, because a high spot becomes a visible bow in a finished wall and a callback from the drywall crew. Bag the scrap as you go rather than leaving a mountain, because cured foam scrap is bulky and it will fill your trailer. Vacuum or sweep the floor, pull the masking carefully so you are not dragging overspray across finishes, and do a final walk with a light at a low angle to catch missed spots and voids. Leaving a clean site is the cheapest marketing you will ever do.",
    keyPoints: [
      "Trim flush while tack free — within the first hour is far easier",
      "High spots become bowed drywall and a callback",
      "Bag scrap as you go, pull masking carefully, walk the site with raking light",
    ],
  },
  {
    title: "Weather, Humidity, and Dew Point",
    category: "Application",
    minutes: 5,
    script:
      "Louisiana humidity is a spray foam variable, not just a comfort complaint. Isocyanate reacts with water, so high humidity and wet surfaces cause foam that is soft, poorly adhered, or full of voids. The rule is dew point. If the substrate temperature is at or below the dew point, there is invisible condensation on the surface and you must not spray. Measure both: an infrared thermometer for the surface and a cheap hygrometer for humidity, then check the spread. A safe working margin is a surface temperature at least five degrees above the dew point. In practice, that is why a Louisiana morning job on a cool metal roof deck needs to wait until the sun warms the panel. Wind matters too: it strips heat from the foam as it lands and it carries overspray. And rain in the forecast means the exterior work does not happen, no matter what the schedule says.",
    keyPoints: [
      "Never spray when the substrate is at or below the dew point",
      "Keep at least a 5°F spread between surface temperature and dew point",
      "Wind steals heat from the foam and carries overspray to the neighbors",
    ],
  },
  {
    title: "Cold and Hot Weather Adjustments",
    category: "Application",
    minutes: 4,
    script:
      "Ambient conditions change the chemistry. In cold weather, everything slows: cream time lengthens, rise is sluggish, and adhesion suffers. Condition the chemical overnight, run temperatures at the upper end of the data sheet range, warm the space if you can, and confirm the substrate is above the product's minimum, commonly forty degrees. Do not simply crank the heat and hope, because overheating the A side can cause its own problems. In hot weather, the opposite: the reaction runs fast, foam can gel before it flows out, you get a rough surface and poor adhesion, and exotherm builds faster so lift discipline matters even more. Back the temperatures down toward the lower end of the range, work in the shade or early morning, and keep the drums out of the sun. Log what settings worked at what ambient temperature. After a season, that log is worth more than any manual.",
    keyPoints: [
      "Cold: condition chemical, run the high end of the range, respect minimum substrate temp",
      "Hot: back temperatures down, work early or shaded, watch exotherm closely",
      "Log settings against ambient conditions and build your own reference",
    ],
  },

  // ── BUILDING SCIENCE (41–48) ───────────────────────────────────
  {
    title: "R-Value, Air Sealing, and Real Performance",
    category: "Building Science",
    minutes: 4,
    script:
      "R value measures resistance to conduction only, and it is measured in a lab with no air moving through the assembly. In a real house, most of the energy loss is air leakage, not conduction. That is why a wall with R thirteen fiberglass and gaps performs far worse than its label, and why spray foam at a lower nominal R value often outperforms a higher R value batt. Foam's advantage is that it is insulation and air barrier in one application. When you sell a job, sell the air seal, not just the number. That said, code inspectors work in R values, so you have to hit the prescriptive number or use a performance path. Know the difference between nominal R value of the material, the whole assembly R value including framing, and the effective performance including air leakage. Being able to explain that clearly is what separates a professional from a guy with a gun.",
    keyPoints: [
      "R value ignores air leakage, which is where most real energy loss happens",
      "Foam is insulation and air barrier in one pass — sell the air seal",
      "Know nominal vs assembly vs effective performance when talking to inspectors and customers",
    ],
  },
  {
    title: "Vapor Retarders and Perm Ratings",
    category: "Building Science",
    minutes: 4,
    script:
      "Perm rating measures how much water vapor passes through a material. Closed cell foam at about two inches usually lands near one perm, which is the line between a Class two and a Class three vapor retarder. Published values at exactly two inches run from about one to one point six perms depending on the product, so if a code official is asking for a Class two vapor retarder you pull the number off that product's data sheet and sometimes you need slightly more than two inches to get there. Open cell is vapor open, often ten perms or more at three and a half inches, which means moisture can move through it. Neither is automatically right. In a hot humid climate like South Louisiana, the moisture drive is mostly from outside in for most of the year, so a vapor retarder toward the exterior side of the assembly usually makes sense, and putting a vapor barrier on the interior of a wall can trap moisture. The critical rule is: never sandwich a wall between two vapor barriers, because anything that gets in can never dry out. Understand which direction the assembly needs to dry, then pick the foam. This is the single most consequential decision on a job.",
    keyPoints: [
      "Closed cell ≈ 1–1.6 perms at 2 inches — verify Class II on the product TDS; open cell is vapor open",
      "Gulf Coast moisture drive is mostly exterior to interior most of the year",
      "Never trap an assembly between two vapor barriers — it must be able to dry somewhere",
    ],
  },
  {
    title: "Condensation and Dew Point in Assemblies",
    category: "Building Science",
    minutes: 4,
    script:
      "Condensation happens when humid air touches a surface below its dew point. Inside a wall or attic, that surface is usually the back of the sheathing in winter or the cold side of an air conditioned assembly in a humid summer. Air-permeable insulation lets humid air reach that cold surface, which is how you get mold on the back of sheathing and rot in a rim joist. Closed cell foam solves it two ways: it stops the air from getting there, and it keeps the sheathing surface warmer because the insulation is in contact with it. That is why adhered foam works in metal buildings and vented attics where a batt fails. When you plan an assembly, ask where the condensing surface is and whether humid air can reach it. If the answer is yes, that is where the foam goes, and it has to be continuous with no gap behind it.",
    keyPoints: [
      "Condensation forms where humid air reaches a surface below dew point",
      "Foam works by blocking the air path and warming the condensing surface",
      "Adhered and continuous with no air gap behind it — a gap defeats the whole thing",
    ],
  },
  {
    title: "Thermal Bridging",
    category: "Building Science",
    minutes: 3,
    script:
      "Wood studs are about R one point two five per inch, so a two by six stud is roughly R six point nine sitting in a wall you filled to R twenty. In a typical wall, framing is twenty to twenty five percent of the surface area once you count corners, headers, and plates. That is a lot of low performance area, and it shows on a thermal camera as stripes. Steel is dramatically worse, conducting hundreds of times better than wood, which is why a metal building or a steel stud wall needs continuous exterior insulation to perform at all. Cavity foam does not fix thermal bridging, it only fixes the cavity. When a customer asks why their new insulation did not perform as expected, framing fraction and thermal bridging is often the honest answer. Continuous insulation over the framing is the fix, and it is worth knowing how to explain it.",
    keyPoints: [
      "Framing is 20–25% of wall area at roughly R-1.25 per inch of wood (a 2x6 stud ≈ R-6.9)",
      "Steel framing bridges far worse and needs continuous exterior insulation",
      "Cavity foam does not solve bridging — only continuous insulation does",
    ],
  },
  {
    title: "Ignition and Thermal Barriers",
    category: "Building Science",
    minutes: 4,
    script:
      "Code treats exposed foam plastic as a fire hazard, and it requires a covering. In the International Residential Code this is section R three sixteen, and in the commercial code it is chapter twenty six. A thermal barrier, typically half inch gypsum board or an approved equivalent, is required wherever the foam is in or adjacent to living space. An ignition barrier, a lighter requirement under R three sixteen point five point three and point four, applies in attics and crawl spaces that are entered only for service of utilities. Some foam products carry a special approval report, an ICC evaluation report, that lets them be left exposed in those service areas without a coating, and some require an intumescent coating sprayed over the foam. You have to know which category your product and your space fall into before you quote the job, because an intumescent coating is real money and real labor. Read the evaluation report for the specific product, not a general rule you heard. Inspectors in Louisiana will look for this and a failed inspection on a finished attic is an expensive fix.",
    keyPoints: [
      "IRC R316: thermal barrier (typically 1/2\" gypsum) required next to living space",
      "R316.5.3/.4: attics and crawls entered only for utility service may allow an ignition barrier",
      "Check the product's ICC evaluation report — coating cost belongs in the bid",
    ],
  },
  {
    title: "Ventilation and Indoor Air Quality",
    category: "Building Science",
    minutes: 4,
    script:
      "When you air seal a house properly, you change how it breathes. An old leaky house exchanged air through its cracks, badly and uncontrollably, but it exchanged. A tight house needs mechanical ventilation, or you get high indoor humidity, stale air, and elevated CO2 and VOC levels. The building science phrase is build tight, ventilate right. On a whole house foam job, part of your professional responsibility is to raise the ventilation question, even though the HVAC contractor owns the fix. Also check combustion appliances. An atmospherically vented gas water heater in a newly sealed space can back-draft carbon monoxide into the house, and that is a life safety issue. Document that you raised it. In humid Louisiana, tight houses also often need supplemental dehumidification, and telling the customer that up front is far better than getting the humidity complaint call in August.",
    keyPoints: [
      "Air sealed houses need mechanical ventilation — build tight, ventilate right",
      "Check atmospherically vented combustion appliances for back-drafting risk",
      "In humid climates plan for dehumidification and tell the customer up front",
    ],
  },
  {
    title: "Moisture, Mold, and Rot",
    category: "Building Science",
    minutes: 4,
    script:
      "Mold needs four things: mold spores, which are everywhere, a food source like wood or paper, a temperature range that matches human comfort, and moisture. You can only control moisture. That is the entire moisture management job in one sentence. Bulk water is the first priority: roofs, flashing, grading, gutters, and plumbing. Capillary action is next: concrete wicking water up into framing, solved with a capillary break. Air transported moisture is third and it is the big one in humid climates, and it is what foam addresses. Vapor diffusion is last and smallest, though it is the one people obsess about. When you walk a job, look for the evidence in that order. If you spray foam over an active bulk water problem, you have not solved anything, you have just hidden it, and when it surfaces in three years the foam contractor gets blamed.",
    keyPoints: [
      "Only moisture is controllable — prioritize bulk water, capillary, air transport, then vapor",
      "Air transported moisture is the dominant hidden problem in humid climates",
      "Never foam over an active water problem; document and report it",
    ],
  },
  {
    title: "Reading a Blower Door Result",
    category: "Building Science",
    minutes: 3,
    script:
      "A blower door depressurizes the house to fifty pascals and measures how much air it takes to hold it there. The results come as CFM50, raw airflow, or as ACH50, air changes per hour, which normalizes for house volume. An old leaky house might be ten to fifteen ACH50. Current energy codes commonly require three to five, and a well done foam house lands well under three. Knowing these numbers gives you a sales tool and a quality control tool. Before and after blower door tests turn your work into a measurable result the customer can see, and they justify a premium price. They also tell you where you missed. During the test, with the house depressurized, walk it with a smoke pencil or the back of your wet hand and you will feel every gap you left at the top plates and penetrations. That feedback makes crews better fast.",
    keyPoints: [
      "ACH50 normalizes leakage for house size; codes commonly require 3–5",
      "Before and after tests prove your value and justify premium pricing",
      "Walk the depressurized house to find exactly what you missed",
    ],
  },

  // ── QUALITY & TROUBLESHOOTING (49–56) ──────────────────────────
  {
    title: "Reading the Foam: What Good Looks Like",
    category: "Quality & Troubleshooting",
    minutes: 4,
    script:
      "Learn to judge foam by eye and hand within seconds of spraying it. Good closed cell is uniform tan or cream, rigid, with a fine even cell structure when you slice it, and it is firm but not brittle. Good open cell is soft, springs back, and has a consistent light color. Cut a sample with a knife and look at the cross section: the cells should be even top to bottom with no dark band in the middle, no layering lines, and no large voids. Smell matters too. A strong fishy or sweet chemical odor after cure means something is off ratio or under-mixed and it will not go away. Press it: closed cell should resist your thumb. Pull a chunk off a scrap board and check adhesion, the foam should tear before it releases from the substrate. Do this on the first pass of every single job, not just when you are worried.",
    keyPoints: [
      "Uniform color, even cell structure, no dark core band or layer lines",
      "Cohesive failure on adhesion test — foam should tear before it releases",
      "Lingering strong odor after cure means off-ratio or poor mix",
    ],
  },
  {
    title: "Off-Ratio Foam: Causes and Cures",
    category: "Quality & Troubleshooting",
    minutes: 5,
    script:
      "Off ratio is the master problem behind most bad foam. Rich on A gives you dark, brittle, crunchy foam that crumbles and smells sharp. Rich on B gives you soft, spongy, sometimes greasy foam that stays tacky and can shrink. Once you identify which way it is off, you know which side is being restricted, because the deficient side is the one with the flow problem. Work the flow path in order: drum level and temperature, transfer pump and its filter, the y-strainer, the proportioner, the hose, the gun screen, and the mix chamber. A plugged filter or a failing check valve on one side is the most common cause. Cold viscous chemical on one side is second. A worn pump seal is third. Never try to correct off ratio by changing temperature alone, and never keep spraying a customer's house while you investigate. Shoot into a bucket until it is right.",
    keyPoints: [
      "A rich = dark, brittle, crunchy. B rich = soft, spongy, tacky",
      "Work the flow path in order on the deficient side: filters, strainers, pump, gun",
      "Never correct off ratio with temperature alone; test into scrap, not the house",
    ],
  },
  {
    title: "Poor Spray Patterns",
    category: "Quality & Troubleshooting",
    minutes: 4,
    script:
      "The pattern is your first diagnostic. A good pattern is a consistent round or fan shape with fine atomization. Tailing or fingers, where strands shoot out beyond the pattern, means the mix chamber is dirty or worn, or pressure is low. Clean or replace the chamber first. Sputtering and pulsing means air in the line or a starving pump, so check drum level, pickup tubes, transfer pump pressure, and every fitting on the suction side for a leak that pulls air. A lopsided pattern means one port is partly plugged, which is both a pattern problem and an off ratio problem. Drooling from the gun after you release the trigger means the air purge is weak or the seals are worn. Work in this order every time: clean the tip, clean the chamber, check air, check pressures on both gauges, then check filters. Do not start by adjusting temperature.",
    keyPoints: [
      "Tailing or fingers = dirty or worn mix chamber, or low pressure",
      "Sputtering = air in the line or a starving pump; check the suction side",
      "Order: tip, chamber, air, pressures, filters — temperature last",
    ],
  },
  {
    title: "Shrinkage and Pull-Away",
    category: "Quality & Troubleshooting",
    minutes: 4,
    script:
      "Shrinkage shows up as foam that has pulled back from the framing, leaving a gap at the stud edges, sometimes days later. It destroys the air seal you were paid to create. The usual causes are too thick a lift, which cooks the core and collapses the cell structure, chemical that was too hot, off ratio toward B side, or spraying on a substrate that was too cold so the foam skinned before it bonded. Occasionally it is old or improperly stored chemical. Diagnose by cutting a sample: a dark scorched core means over-thick lifts and heat. A uniformly soft sample points to ratio or chemistry. The fix is always the same in the moment: stop, correct the cause, remove the affected foam, and respray. You cannot patch shrinkage with a bead of caulk and call it done, because the customer will find it and the inspector will too.",
    keyPoints: [
      "Shrinkage means the air seal failed — gaps at framing edges",
      "Dark scorched core = over-thick lift; uniformly soft = ratio or chemistry",
      "Remove and respray; do not patch a shrinkage gap",
    ],
  },
  {
    title: "Adhesion Failure and Delamination",
    category: "Quality & Troubleshooting",
    minutes: 4,
    script:
      "When foam falls off the substrate, look at the failure surface. If the substrate side is clean, the foam never bonded and the cause is surface contamination, moisture, dust, or a cold substrate. If foam is still stuck to the wood and the break is inside the foam, that is cohesive failure and the foam itself is weak, which points to ratio or lift problems. Between-layer delamination, where lift two peels off lift one, means you waited too long between passes and the first lift skinned over, or the first lift was contaminated by overspray dust. Prevention is all in the prep: clean, dry, warm substrate, and disciplined pass timing. Test adhesion on every job with a small pull test before you commit to a whole deck. Two minutes of testing beats a day of scraping a ceiling.",
    keyPoints: [
      "Clean substrate at the failure surface = contamination, moisture, or cold",
      "Break inside the foam = weak foam, look at ratio and lifts",
      "Layer delamination = passes spaced too far apart or a contaminated first lift",
    ],
  },
  {
    title: "Odor Complaints",
    category: "Quality & Troubleshooting",
    minutes: 4,
    script:
      "A lingering odor complaint is the most expensive problem in this trade because it is subjective, it is emotional, and the fix can mean removing everything. Normal cured foam has a faint odor that fades within a day or two with ventilation. A persistent fishy, sweet, or amine smell weeks later almost always means off ratio, under mixed B side, or foam sprayed too thick. Prevention is the only real cure: correct ratio, disciplined lifts, mixed drums, and full ventilation with a real re-entry period. If a complaint comes in, respond fast and respectfully, do not dismiss it. Ventilate aggressively, take samples, get the lot number, and involve the manufacturer's technical rep early, because they have seen it before and their support matters if a claim develops. Document everything from the first phone call. The contractors who lose these fights are the ones who went quiet.",
    keyPoints: [
      "Normal odor fades in a day or two with ventilation",
      "Persistent odor points to off ratio, unmixed B side, or over-thick lifts",
      "Respond fast, pull lot numbers, and involve the manufacturer's tech rep early",
    ],
  },
  {
    title: "Yield Problems and Board Foot Math",
    category: "Quality & Troubleshooting",
    minutes: 5,
    script:
      "A board foot is one square foot at one inch thick. Total board feet equals square feet times inches of thickness. A standard fifty five gallon set of closed cell is generally rated around four thousand board feet, and open cell around fifteen to seventeen thousand, but the number on the label is a laboratory yield and nobody hits it in the field. Real world yield of eighty five to ninety percent of rated is good. If you are getting sixty five percent, you have a problem worth money. Common causes: over-application, meaning you sprayed three inches where two was specified, cold chemical that does not expand fully, off ratio, wasteful technique with excess trimming, and simple measuring error. Track yield on every job. Gallons in versus board feet out is the single best number for measuring whether your crew is improving, and it is directly your profit margin.",
    keyPoints: [
      "Board feet = square feet × inches of thickness",
      "Field yield of 85–90% of rated is good; label yield is a lab number",
      "Track gallons in versus board feet out on every job — it is your margin",
    ],
  },
  {
    title: "Quality Control and Documentation",
    category: "Quality & Troubleshooting",
    minutes: 4,
    script:
      "Build a standard record for every job and fill it out the same way every time. Before: photos of the space, existing conditions, moisture readings, substrate temperature, ambient temperature and humidity. During: proportioner settings, both pressures, both temperatures, lot numbers, and a photo of the test shot. Depth checks with a probe gauge on a grid, roughly every ten linear feet, recorded not just eyeballed. After: photos of the finished work, trimmed and cleaned, plus gallons used and board feet achieved. It sounds like a lot until the first time a customer or an inspector challenges you and you hand them a complete file. It also makes you better, because patterns show up in the data that you would never notice by memory. In this app, log it as you go so the record builds itself and the whole crew can see it.",
    keyPoints: [
      "Record before, during, and after: conditions, settings, lot numbers, depths, photos",
      "Depth checks on a grid every ~10 feet, recorded not eyeballed",
      "A complete file is your defense and your improvement data",
    ],
  },

  // ── JOBSITE & BUSINESS (57–60+) ────────────────────────────────
  {
    title: "Measuring and Estimating a Job",
    category: "Jobsite & Business",
    minutes: 5,
    script:
      "Estimating is measuring plus math plus honesty about labor. Measure walls as length times height, and deduct large openings but not small ones. Attic decks are the tricky part: the sloped roof area is larger than the floor footprint, so multiply the footprint by a pitch factor, and add the gable end triangles, which are base times height divided by two. Convert everything to board feet by multiplying square feet by inches of thickness. Divide by your real world yield per set, not the label yield, to get sets required. Then labor: prep and masking hours, spray hours, cooling time between lifts, trim and cleanup, plus mobilization. Add overhead and your margin. The two errors that kill margins are forgetting cooling time between closed cell lifts and using label yield. Walk the site before you quote whenever you can, because a photo never shows you the access problem.",
    keyPoints: [
      "Board feet = square feet × inches; divide by your real yield, not label yield",
      "Attic decks need a pitch factor plus gable triangles",
      "Price the cooling time between lifts and always walk the site",
    ],
  },
  {
    title: "Customer Communication and Expectations",
    category: "Jobsite & Business",
    minutes: 4,
    script:
      "Most complaints are expectation failures, not workmanship failures. Before the job, walk the space with the customer and cover five things in writing: what areas are being sprayed and to what thickness, what is being masked and protected, that there will be an odor and a re-entry period with a specific time, that pets and people and plants must be out, and that some overspray on unfinished surfaces is normal. Tell them about the HVAC shutdown. Tell them they may need dehumidification afterward in a humid climate. Set the schedule honestly, including the cooling time that makes a closed cell crawl space take two days instead of one. Then over-communicate during the job: a text with a photo at midday costs nothing and builds enormous trust. When something goes wrong, call them before they call you. That single habit separates the companies that grow from the ones that fight.",
    keyPoints: [
      "Put scope, thickness, masking, odor, and re-entry timing in writing before you start",
      "Explain HVAC shutdown, occupancy, and post-job humidity expectations",
      "Over-communicate during the job and call first when something goes wrong",
    ],
  },
  {
    title: "Louisiana Code and Permitting Notes",
    category: "Jobsite & Business",
    minutes: 4,
    script:
      "Louisiana follows the state uniform construction code, which adopts a version of the International Residential Code and International Energy Conservation Code, and parishes can amend and enforce differently. Most of the state is in climate zone two, with a small northern portion in zone three, which drives the prescriptive R value requirements for ceilings, walls, and floors. Know the current numbers for your parish rather than a national average. Unvented attic assemblies are allowed but have specific requirements, including the air impermeable insulation being applied in contact with the underside of the deck and rules about vapor diffusion ports in some cases. Thermal and ignition barrier requirements apply as discussed. Coastal parishes add wind uplift and flood requirements that affect assemblies. And licensing matters: know what the state licensing board requires for the size of work you are taking. Getting this wrong is a failed inspection and a delayed draw.",
    keyPoints: [
      "Most of Louisiana is climate zone 2; confirm current parish-adopted R values",
      "Unvented attic assemblies have specific code requirements — verify before quoting",
      "Coastal parishes add wind and flood requirements; confirm licensing scope",
    ],
  },
  {
    title: "Crew Rhythm and the Professional Habit",
    category: "Jobsite & Business",
    minutes: 4,
    script:
      "The difference between a crew that does four thousand board feet a day and one that does eight thousand is almost never spray speed. It is setup, sequence, and not having to stop. Load the truck the night before against a list. Assign roles at the start of the day: who sprays, who tends hose and drums, who masks the next area, who cleans behind. Prep the next room while the current lift cools instead of standing around. Rotate the sprayer, because a tired sprayer makes thick spots and thick spots make callbacks. Keep the hose managed by a dedicated person so the sprayer never fights it. Debrief for two minutes at the end of every day: what slowed us down, what broke, what do we need tomorrow. Write it in the app. Small consistent habits compound into a crew that finishes early and comes home safe, which is the whole point.",
    keyPoints: [
      "Speed comes from setup and sequence, not from moving the gun faster",
      "Assign roles, prep the next area during cooling time, rotate the sprayer",
      "Two-minute end of day debrief logged in the app compounds over a season",
    ],
  },
];

export const LESSONS: Lesson[] = RAW.map((l, i) => ({
  ...l,
  id: `lesson-${String(i + 1).padStart(2, "0")}`,
  num: i + 1,
}));

export function lessonsByCategory(cat: LessonCategory | "All"): Lesson[] {
  return cat === "All" ? LESSONS : LESSONS.filter((l) => l.category === cat);
}

/** Full narration text for a lesson, including the title intro. */
export function lessonNarration(l: Lesson): string {
  return `Lesson ${l.num}. ${l.title}. ${l.script}`;
}
