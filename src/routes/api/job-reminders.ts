import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  buildJobReminderSms,
  getCentralDateKey,
  getCentralHour,
  getGoogleMapsUrl,
  getNextCentralDateKey,
  normalizeUsPhone,
} from "@/lib/job-reminder";

const companyStateSchema = z.object({
  jobs: z
    .array(
      z.object({
        id: z.string(),
        code: z.string(),
        customerId: z.string(),
        address: z.string(),
        city: z.string(),
        scope: z.string(),
        status: z.string(),
        scheduledFor: z.string(),
        crewIds: z.array(z.string()),
      }),
    )
    .optional()
    .default([]),
  customers: z
    .array(z.object({ id: z.string(), name: z.string() }))
    .optional()
    .default([]),
  crew: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        active: z.boolean(),
        employeeId: z.string().optional(),
        phone: z.string().optional(),
      }),
    )
    .optional()
    .default([]),
  employees: z
    .array(z.object({ id: z.string(), phone: z.string().optional() }))
    .optional()
    .default([]),
  settings: z
    .object({
      notifications: z.object({ crewJobReminder: z.boolean().optional() }).optional(),
    })
    .optional(),
});

type DeliveryKey = { job_id: string; crew_member_id: string; job_date: string };

async function claimDelivery(
  supabaseAdmin: Awaited<typeof import("@/integrations/supabase/client.server")>["supabaseAdmin"],
  key: DeliveryKey,
): Promise<boolean> {
  const now = new Date().toISOString();
  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("job_reminder_deliveries")
    .upsert(
      { ...key, status: "sending", updated_at: now },
      {
        onConflict: "job_id,crew_member_id,job_date",
        ignoreDuplicates: true,
      },
    )
    .select("job_id")
    .maybeSingle();
  if (insertError) throw new Error(insertError.message);
  if (inserted) return true;

  const { data: retry, error: retryError } = await supabaseAdmin
    .from("job_reminder_deliveries")
    .update({ status: "sending", error: null, updated_at: now })
    .eq("job_id", key.job_id)
    .eq("crew_member_id", key.crew_member_id)
    .eq("job_date", key.job_date)
    .eq("status", "failed")
    .select("job_id")
    .maybeSingle();
  if (retryError) throw new Error(retryError.message);
  if (retry) return true;

  const staleBefore = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: stale, error: staleError } = await supabaseAdmin
    .from("job_reminder_deliveries")
    .update({ status: "sending", error: null, updated_at: now })
    .eq("job_id", key.job_id)
    .eq("crew_member_id", key.crew_member_id)
    .eq("job_date", key.job_date)
    .eq("status", "sending")
    .lt("updated_at", staleBefore)
    .select("job_id")
    .maybeSingle();
  if (staleError) throw new Error(staleError.message);
  return !!stale;
}

async function sendSms(to: string, body: string): Promise<string> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  const from = normalizeUsPhone(fromNumber);
  if (!accountSid || !authToken || !fromNumber) {
    throw new Error("Missing TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_FROM_NUMBER.");
  }
  if (!from) throw new Error("TWILIO_FROM_NUMBER must be a valid phone number.");
  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    },
  );
  const payload = (await response.json().catch(() => null)) as {
    sid?: string;
    message?: string;
  } | null;
  if (!response.ok || !payload?.sid) {
    throw new Error(payload?.message ?? `Twilio request failed (${response.status}).`);
  }
  return payload.sid;
}

export const Route = createFileRoute("/api/job-reminders")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const cronSecret = process.env.CRON_SECRET;
        if (!cronSecret)
          return Response.json({ error: "CRON_SECRET is not configured." }, { status: 503 });
        if (request.headers.get("authorization") !== `Bearer ${cronSecret}`) {
          return Response.json({ error: "Unauthorized." }, { status: 401 });
        }

        const now = new Date();
        if (![16, 17].includes(getCentralHour(now))) {
          return Response.json({ sent: 0, skipped: "Outside the daily Central send window." });
        }

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data, error } = await supabaseAdmin
            .from("company_state")
            .select("data")
            .eq("id", "default")
            .maybeSingle();
          if (error) throw new Error(error.message);
          if (!data?.data) return Response.json({ sent: 0, skipped: "Company state is empty." });

          const parsed = companyStateSchema.safeParse(data.data);
          if (!parsed.success) {
            return Response.json(
              { error: "Company state is invalid.", details: parsed.error.issues },
              { status: 500 },
            );
          }
          const state = parsed.data;
          if (state.settings?.notifications?.crewJobReminder === false) {
            return Response.json({ sent: 0, skipped: "Crew SMS reminders are disabled." });
          }

          const today = getCentralDateKey(now);
          const tomorrow = getNextCentralDateKey(now);
          const scheduledJobs = state.jobs.filter(
            (job) =>
              job.status === "scheduled" &&
              Number.isFinite(new Date(job.scheduledFor).getTime()) &&
              getCentralDateKey(new Date(job.scheduledFor)) === tomorrow,
          );
          let sent = 0;
          let skipped = 0;
          const failures: string[] = [];

          for (const job of scheduledJobs) {
            const customer = state.customers.find((item) => item.id === job.customerId);
            const message = buildJobReminderSms({
              job,
              customerName: customer?.name ?? "Customer",
              mapsUrl: getGoogleMapsUrl(`${job.address}, ${job.city}`),
            });
            for (const crewId of job.crewIds) {
              const member = state.crew.find((item) => item.id === crewId);
              if (!member?.active) {
                skipped += 1;
                continue;
              }
              const employee = member.employeeId
                ? state.employees.find((item) => item.id === member.employeeId)
                : undefined;
              const phone = normalizeUsPhone(member.phone) ?? normalizeUsPhone(employee?.phone);
              if (!phone) {
                skipped += 1;
                continue;
              }

              const key = { job_id: job.id, crew_member_id: member.id, job_date: tomorrow };
              let providerSid: string | undefined;
              try {
                if (!(await claimDelivery(supabaseAdmin, key))) {
                  skipped += 1;
                  continue;
                }
                providerSid = await sendSms(phone, message);
                const { error: updateError } = await supabaseAdmin
                  .from("job_reminder_deliveries")
                  .update({
                    status: "sent",
                    provider_sid: providerSid,
                    error: null,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("job_id", key.job_id)
                  .eq("crew_member_id", key.crew_member_id)
                  .eq("job_date", key.job_date);
                if (updateError) {
                  failures.push(
                    `${job.code} / ${member.name}: SMS accepted, but delivery log update failed: ${updateError.message}`,
                  );
                  continue;
                }
                sent += 1;
              } catch (sendError) {
                const message =
                  sendError instanceof Error ? sendError.message : "Unknown SMS delivery error.";
                if (providerSid) {
                  failures.push(
                    `${job.code} / ${member.name}: SMS accepted, but delivery log update failed: ${message}`,
                  );
                } else {
                  const { error: logError } = await supabaseAdmin
                    .from("job_reminder_deliveries")
                    .update({
                      status: "failed",
                      error: message.slice(0, 1000),
                      updated_at: new Date().toISOString(),
                    })
                    .eq("job_id", key.job_id)
                    .eq("crew_member_id", key.crew_member_id)
                    .eq("job_date", key.job_date);
                  failures.push(
                    `${job.code} / ${member.name}: ${message}${logError ? `; could not save failure: ${logError.message}` : ""}`,
                  );
                }
              }
            }
          }

          return Response.json(
            { date: today, scheduledJobs: scheduledJobs.length, sent, skipped, failures },
            {
              status: failures.length ? 502 : 200,
            },
          );
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unknown reminder delivery error.";
          console.error("[Job reminders]", message);
          return Response.json({ error: message }, { status: 500 });
        }
      },
    },
  },
});
