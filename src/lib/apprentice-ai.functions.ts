// AI coach for the apprenticeship program: answers questions, grades
// comprehension checks, and writes a plain-language daily briefing.
import { createServerFn } from "@tanstack/react-start";
import { generateText, Output, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const MODEL = "google/gemini-3.6-flash";

const SYSTEM = `You are the Foam Guru apprentice coach for Bayou Spray Foam Solutions, a Louisiana (climate zone 2/3, hot + humid) spray polyurethane foam contractor.

You are training a brand-new apprentice with no industry experience.
- Speak plainly. Short sentences. No corporate filler.
- Safety answers are never softened: iso exposure, fire risk, and re-entry times are non-negotiable.
- Use field units the crew uses: PSI, °F, board feet, gallons, sets.
- If a question is outside the apprenticeship material, answer briefly and point them back to the day's topic.
- Never discuss pricing, bids, margins, payroll, or any company financials with an apprentice. If asked, say that's owner-only and move on.`;

const DayContext = z.object({
  day: z.number(),
  title: z.string(),
  summary: z.string(),
  objectives: z.array(z.string()),
  tasks: z.array(z.string()),
  moduleContent: z.string().optional(),
});

function dayBlock(d: z.infer<typeof DayContext>) {
  return `DAY ${d.day}: ${d.title}
${d.summary}

Objectives:
${d.objectives.map((o) => `- ${o}`).join("\n")}

Hands-on tasks:
${d.tasks.map((t) => `- ${t}`).join("\n")}

${d.moduleContent ? `Reference material:\n${d.moduleContent}` : ""}`;
}

/** Free-form Q&A scoped to a training day. */
export const askCoach = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ question: z.string().min(2), day: DayContext }).parse(input),
  )
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const { text } = await generateText({
      model: gateway(MODEL),
      system: SYSTEM,
      prompt: `The apprentice is on this training day:\n\n${dayBlock(data.day)}\n\nApprentice question: "${data.question}"\n\nAnswer in under 180 words. Use markdown bullets when listing steps.`,
    });
    return { answer: text };
  });

/** One-tap "what am I learning today and why it matters". */
export const dailyBriefing = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ day: DayContext }).parse(input))
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const { text } = await generateText({
      model: gateway(MODEL),
      system: SYSTEM,
      prompt: `Write today's briefing for the apprentice.\n\n${dayBlock(data.day)}\n\nFormat with these markdown sections, under 200 words total:\n**What you're learning today** (2-3 sentences)\n**Why it matters on a real job** (2-3 sentences)\n**Watch out for** (3 short bullets of the mistakes rookies make)`,
    });
    return { briefing: text };
  });

const GradeSchema = z.object({
  score: z.number().describe("0-100 overall comprehension score."),
  passed: z.boolean().describe("True only when the apprentice clearly understands the safety-critical points."),
  notes: z.string().describe("Two to four sentences of plain feedback: what they got right and exactly what to review."),
  perQuestion: z.array(
    z.object({
      question: z.string(),
      verdict: z.enum(["correct", "partial", "incorrect"]),
      correction: z.string().describe("The right answer, one or two sentences. Empty if fully correct."),
    }),
  ),
});

export type GradeResult = z.infer<typeof GradeSchema>;

/** Grades the apprentice's answers to the day's comprehension questions. */
export const gradeAnswers = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        day: DayContext,
        answers: z.array(z.object({ question: z.string(), answer: z.string() })),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("Missing LOVABLE_API_KEY");
    const gateway = createLovableAiGatewayProvider(key);

    const prompt = `Grade this apprentice comprehension check.

${dayBlock(data.day)}

Answers:
${data.answers.map((a, i) => `${i + 1}. Q: ${a.question}\n   A: ${a.answer || "(no answer)"}`).join("\n")}

Grade honestly — this is a safety trade. Pass only if every safety-critical answer is right and the overall score is 80 or above. Blank answers are incorrect.`;

    try {
      const { output } = await generateText({
        model: gateway(MODEL),
        system: SYSTEM,
        prompt,
        output: Output.object({ schema: GradeSchema }),
      });
      return normalize(output);
    } catch (error) {
      if (NoObjectGeneratedError.isInstance(error)) {
        try {
          const parsed = JSON.parse((error.text ?? "{}").replace(/^```json\s*|```$/g, ""));
          return normalize(GradeSchema.parse(parsed));
        } catch {
          throw new Error("The coach couldn't grade that. Try submitting again.");
        }
      }
      throw error;
    }
  });

function normalize(g: GradeResult): GradeResult {
  const score = Math.max(0, Math.min(100, Math.round(g.score)));
  return { ...g, score, passed: g.passed && score >= 80 };
}
