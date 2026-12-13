import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Role = "super_admin" | "owner" | "field";

async function requireOwner(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  const roles = (data ?? []).map((r) => r.role as Role);
  if (!roles.includes("owner") && !roles.includes("super_admin")) {
    throw new Error("Forbidden: owner access required");
  }
}

export const listInvites = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireOwner(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("allowed_emails")
      .select("email, role, created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return { invites: data ?? [] };
  });

export const createInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((v) =>
    z.object({
      email: z.string().email(),
      role: z.enum(["owner", "field"]),
      sendEmail: z.boolean().optional().default(true),
    }).parse(v),
  )
  .handler(async ({ data, context }) => {
    await requireOwner(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.toLowerCase().trim();

    // 1. Add to allow-list so future sign-ins are permitted.
    const { error: upErr } = await supabaseAdmin
      .from("allowed_emails")
      .upsert({ email, role: data.role }, { onConflict: "email" });
    if (upErr) throw new Error(upErr.message);

    // 2. Look up an existing auth user with this email — merge if found.
    let existingUserId: string | null = null;
    for (let page = 1; !existingUserId; page += 1) {
      const { data: list, error: listError } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
      if (listError) throw new Error(listError.message);
      const users = list?.users ?? [];
      existingUserId = users.find((user) => (user.email ?? "").toLowerCase() === email)?.id ?? null;
      if (existingUserId || users.length < 1000) break;
    }

    let merged = false;
    if (existingUserId) {
      // Grant the role to the existing account so they don't need a new signup.
      const { error: roleErr } = await supabaseAdmin
        .from("user_roles")
        .upsert({ user_id: existingUserId, role: data.role }, { onConflict: "user_id,role" });
      if (roleErr) throw new Error(roleErr.message);
      merged = true;
    }

    let emailSent = false;
    let emailError: string | null = null;
    if (data.sendEmail) {
      if (existingUserId) {
        // Existing users already have credentials; do not claim a generated link was emailed.
        emailError = "Existing account linked. No email was sent.";
      } else {
        const { error: inviteErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(email);
        if (inviteErr) emailError = inviteErr.message;
        else emailSent = true;
      }
    }
    return { ok: true, emailSent, emailError, merged, existed: !!existingUserId };
  });

export const revokeInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((v) => z.object({ email: z.string().email() }).parse(v))
  .handler(async ({ data, context }) => {
    await requireOwner(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("allowed_emails")
      .delete()
      .ilike("email", data.email);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
