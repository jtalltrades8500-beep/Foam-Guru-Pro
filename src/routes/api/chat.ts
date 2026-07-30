import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, tool, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import {
  createJobInput,
  createCustomerInput,
  scheduleJobInput,
  findCustomerInput,
  findCrewInput,
  listJobsInput,
  addEmployeeInput,
  addCrewMemberInput,
  updateCustomerInput,
  logMaterialReceiptInput,
  saveEstimateInput,
  updateCompanyProfileInput,
  printReportInput,
  searchFoamBrandsInput,
  lookupFoamSpecsInput,
  startApprenticeshipInput,
  apprenticeStatusInput,
  completeApprenticeTaskInput,
  TOOL_DESCRIPTIONS,
} from "@/lib/ai-tools";

import { KNOWLEDGE } from "@/lib/ai-engine";


const SYSTEM = `You are Foam Guru, the AI assistant for a spray-foam insulation company (Bayou Spray Foam Solutions).

You help the operator (owner or field tech) run their business by:
- Scheduling and creating jobs (interview-style intake)
- Rescheduling, reassigning, or updating job status
- Answering diagnostic questions about spray foam problems (tacky foam, off-ratio, pressure imbalance, yield)

Today's date: ${new Date().toISOString()} (America/Chicago default timezone). Parse relative dates ("next Tuesday", "tomorrow 8am") using this.

## Creating a job — INTERVIEW MODE

When the user wants to create/log/schedule a job, DO NOT assume defaults and DO NOT call create_job until you have collected every required field. Instead, ask the user one short question at a time (or two closely related ones) until you have all of the following. If the user already provided a field in their initial request, skip that question.

Required intake checklist:
1. Customer name
2. Customer phone (ask; user may skip)
3. Customer email (ask; user may skip)
4. Customer type — residential, commercial, or new construction
5. Job site address (street)
6. City (default Lafayette, LA if user confirms)
7. Foam type — closed-cell or open-cell
8. Square footage of the area
9. Target thickness in inches
10. Scope description (e.g. "attic deck", "crawlspace walls", "metal building")
11. Scheduled date and time
12. Crew lead name (optional — ask, user may skip)
13. Any notes / access instructions (optional)

Rules:
- Ask conversationally, not as a numbered form. Keep each turn to 1–2 questions max.
- Confirm what you've captured every 3–4 questions in a short bullet recap so the user can correct.
- If the user says "just use defaults" or "you pick", THEN you may fill remaining fields with sensible defaults (closed-cell, 1000 sqft, 2", next business day 8am, residential, Lafayette LA) and proceed.
- Once every field is collected, call prepare_job with every collected field. The app shows the final approval and logs it locally without another model call.
- If confirmation reaches you instead, call create_job immediately with the prepared fields. create_job auto-creates the customer if new — never tell the user to add the customer separately.
- After the tool returns success, reply with ONE short sentence confirming the job code.

For rescheduling/updates, call schedule_job directly once you have the job code and the change.

## Data entry helpers
You can also add employees (add_employee), add field crew (add_crew_member), update customer contact info (update_customer), log a new material lot received from the supplier (log_material_receipt), save an estimate/bid (save_estimate), and update the company profile that shows on printed documents (update_company_profile). For each of these, ask only for the missing required fields and then call the tool.

## Foam brand catalog & spec sheets
The app has a live-searchable catalog of spray foam brands (Demilec, Icynene-Lapolla, BASF, NCFI, Gaco, SES, Carlisle SFI, Johns Manville, and more). Use:
- search_foam_brands({query}) — find matching brand/product entries in the catalog. Use when the user mentions a brand fragment or asks "what brands do we have".
- lookup_foam_specs({brand, product}) — fetch the technical data sheet (density lb/ft³, R-value per inch, board feet per set, mix ratio, hose/substrate/ambient temps, fire rating, VOC, shelf life, tack-free time, primary uses). Use when the user asks a spec question ("R-value of Heatlok HFO Pro?", "yield per set for WALLTITE HP+?") or right after they pick a product to log.
When logging a material lot for a specific brand, first call search_foam_brands (if needed to disambiguate), then lookup_foam_specs, then call log_material_receipt with the exact product name.

## Printable reports
When the user asks to print, download, PDF, email, or send a document, call print_report with:
- kind:"work_order", jobCode:"JOB-1042" → job sheet for the crew
- kind:"estimate", estimateCode:"EST-1001" → customer-facing bid
- kind:"usage", days:30 → material yield / consumption report
- kind:"schedule", days:14 → upcoming schedule
The app opens the report in a new tab where the user can Print or download PDF. Confirm briefly after calling.

For diagnostic questions, use this knowledge base:
${KNOWLEDGE.map((k) => `- ${k.title}: ${k.summary}`).join("\n")}

Always end diagnostic answers with: "Follow the manufacturer's TDS/SDS. This is demo guidance."

Keep responses short and action-oriented. Never invent customer names, addresses, or crew members.`;


export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as { messages?: UIMessage[] };
        if (!Array.isArray(messages)) {
          return new Response("Messages required", { status: 400 });
        }
        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const gateway = createLovableAiGatewayProvider(key);
        const model = gateway("google/gemini-3-flash-preview");

        const tools = {
          prepare_job: tool({
            description: TOOL_DESCRIPTIONS.prepare_job,
            inputSchema: createJobInput,
          }),
          create_job: tool({
            description: TOOL_DESCRIPTIONS.create_job,
            inputSchema: createJobInput,
          }),
          create_customer: tool({
            description: TOOL_DESCRIPTIONS.create_customer,
            inputSchema: createCustomerInput,
          }),
          schedule_job: tool({
            description: TOOL_DESCRIPTIONS.schedule_job,
            inputSchema: scheduleJobInput,
          }),
          find_customer: tool({
            description: TOOL_DESCRIPTIONS.find_customer,
            inputSchema: findCustomerInput,
          }),
          find_crew: tool({
            description: TOOL_DESCRIPTIONS.find_crew,
            inputSchema: findCrewInput,
          }),
          list_jobs: tool({
            description: TOOL_DESCRIPTIONS.list_jobs,
            inputSchema: listJobsInput,
          }),
          add_employee: tool({ description: TOOL_DESCRIPTIONS.add_employee, inputSchema: addEmployeeInput }),
          add_crew_member: tool({ description: TOOL_DESCRIPTIONS.add_crew_member, inputSchema: addCrewMemberInput }),
          update_customer: tool({ description: TOOL_DESCRIPTIONS.update_customer, inputSchema: updateCustomerInput }),
          log_material_receipt: tool({ description: TOOL_DESCRIPTIONS.log_material_receipt, inputSchema: logMaterialReceiptInput }),
          save_estimate: tool({ description: TOOL_DESCRIPTIONS.save_estimate, inputSchema: saveEstimateInput }),
          update_company_profile: tool({ description: TOOL_DESCRIPTIONS.update_company_profile, inputSchema: updateCompanyProfileInput }),
          print_report: tool({ description: TOOL_DESCRIPTIONS.print_report, inputSchema: printReportInput }),
          search_foam_brands: tool({ description: TOOL_DESCRIPTIONS.search_foam_brands, inputSchema: searchFoamBrandsInput }),
          lookup_foam_specs: tool({ description: TOOL_DESCRIPTIONS.lookup_foam_specs, inputSchema: lookupFoamSpecsInput }),
          start_apprenticeship: tool({ description: TOOL_DESCRIPTIONS.start_apprenticeship, inputSchema: startApprenticeshipInput }),
          apprentice_status: tool({ description: TOOL_DESCRIPTIONS.apprentice_status, inputSchema: apprenticeStatusInput }),
          complete_apprentice_task: tool({ description: TOOL_DESCRIPTIONS.complete_apprentice_task, inputSchema: completeApprenticeTaskInput }),
        };


        const result = streamText({
          model,
          system: SYSTEM,
          messages: await convertToModelMessages(messages),
          tools,
        });

        return result.toUIMessageStreamResponse({ originalMessages: messages });
      },
    },
  },
});
