import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const checkEmailAllowed = createServerFn({ method: "POST" })
  .inputValidator((v) => z.object({ email: z.string().email() }).parse(v))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("allowed_emails")
      .select("email")
      .ilike("email", data.email)
      .maybeSingle();
    return { allowed: !!row };
  });

export const claimMyRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = (context.claims as { email?: string }).email;
    if (!email) return { role: null as null | "super_admin" | "owner" | "field" };

    const { data: allowed } = await supabaseAdmin
      .from("allowed_emails")
      .select("role")
      .ilike("email", email)
      .maybeSingle();

    if (!allowed) return { role: null };

    await supabaseAdmin
      .from("user_roles")
      .upsert(
        { user_id: context.userId, role: allowed.role },
        { onConflict: "user_id,role", ignoreDuplicates: true },
      );

    return { role: allowed.role as "super_admin" | "owner" | "field" };
  });
