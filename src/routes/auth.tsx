import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkEmailAllowed, claimMyRole } from "@/lib/allowlist.functions";
import { lovable } from "@/integrations/lovable/index";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Shield, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { setKeepSignedIn } from "@/lib/session-persistence";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Foam Guru" },
      { name: "description", content: "Sign in to Foam Guru." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

function withAuthTimeout<T>(promise: PromiseLike<T>, milliseconds = 12000): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => {
      window.setTimeout(() => reject(new Error("AUTH_TIMEOUT")), milliseconds);
    }),
  ]);
}

function AuthPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [keepSignedIn, setKeepSignedInState] = useState(true);

  // If already signed in, bounce to dashboard. Never leave this screen
  // indefinitely blocked if a stale saved session or network request hangs.
  useEffect(() => {
    let alive = true;
    void withAuthTimeout(
      Promise.resolve().then(() => supabase.auth.getSession()),
      5000,
    )
      .then(({ data }) => {
        if (!alive) return;
        if (data.session) navigate({ to: "/" });
        else setChecking(false);
      })
      .catch(() => {
        if (!alive) return;
        // Session restoration only decides whether to redirect. The sign-in
        // form must remain usable even when that restoration cannot finish.
        setChecking(false);
      });
    return () => { alive = false; };
  }, [navigate]);

  async function ensureAllowed(addr: string): Promise<boolean> {
    const { data, error } = await (async () => {
      try {
        const res = await checkEmailAllowed({ data: { email: addr } });
        return { data: res.allowed, error: null as Error | null };
      } catch (e) {
        return { data: false, error: e as Error };
      }
    })();
    if (error) { toast.error("Couldn't verify email access"); return false; }
    if (!data) {
      toast.error("This email isn't on the company allowlist. Ask the owner to add you.");
      return false;
    }
    return true;
  }

  async function assignRoleForEmail(_userId: string, _addr: string) {
    // Role row is created server-side by claimMyRole (uses service role) on first signin.
    try { await claimMyRole(); } catch { /* noop */ }
  }

  async function onSignIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      setKeepSignedIn(keepSignedIn);
      const { data, error } = await withAuthTimeout(
        supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        }),
      );
      if (error) {
        toast.error(error.message === "Invalid login credentials"
          ? "That email or password is incorrect. Try again or reset your password."
          : error.message);
        return;
      }
      if (!data.session) {
        toast.error("Sign-in did not complete. Please try again.");
        return;
      }
      navigate({ to: "/", replace: true });
    } catch (error) {
      toast.error(error instanceof Error && error.message === "AUTH_TIMEOUT"
        ? "Sign-in is taking too long. Check your connection and try again."
        : "Couldn't reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onForgotPassword() {
    if (!email) { toast.error("Enter your email above first"); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Password reset link sent. Check your email.");
  }

  async function onSignUp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (!(await ensureAllowed(email))) { setBusy(false); return; }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    if (error) { setBusy(false); toast.error(error.message); return; }
    if (data.user) await assignRoleForEmail(data.user.id, email);
    setBusy(false);
    if (data.session) {
      toast.success("Account created");
      navigate({ to: "/" });
    } else {
      toast.success("Check your email to confirm your account.");
    }
  }

  async function onGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/auth",
    });
    if (result.error) { setBusy(false); toast.error("Google sign-in failed"); return; }
    if (result.redirected) return;
    // Popup path: session already set. Verify allowlist.
    const { data: session } = await supabase.auth.getSession();
    const userEmail = session.session?.user.email;
    if (!userEmail) { setBusy(false); return; }
    const ok = await ensureAllowed(userEmail);
    if (!ok) {
      await supabase.auth.signOut();
      setBusy(false);
      return;
    }
    // Ensure a role row exists for this user
    const uid = session.session!.user.id;
    const { data: existing } = await supabase.from("user_roles").select("id").eq("user_id", uid).maybeSingle();
    if (!existing) await assignRoleForEmail(uid, userEmail);
    setBusy(false);
    navigate({ to: "/" });
  }

  if (checking) {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground grid place-items-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-3 justify-center mb-6">
          <div className="grid place-items-center h-11 w-11 rounded-xl gradient-primary shadow-glow">
            <Shield className="h-6 w-6 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <div>
            <div className="text-lg font-black tracking-wide leading-none">FOAM GURU</div>
            <div className="text-[11px] text-muted-foreground mt-1">Bayou Spray Foam Solutions</div>
          </div>
        </div>

        <Card className="p-5 border-border/60 gradient-surface">
          <Tabs value={mode} onValueChange={(v) => setMode(v as "signin" | "signup")}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin" className="mt-4">
              <form onSubmit={onSignIn} className="space-y-3">
                <Field label="Email">
                    <Input autoFocus type="email" inputMode="email" autoCapitalize="none" autoCorrect="off" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
                <Field label="Password">
                  <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                </Field>
                <label className="flex items-center gap-2 text-xs text-muted-foreground select-none cursor-pointer">
                  <Checkbox
                    checked={keepSignedIn}
                    onCheckedChange={(v) => setKeepSignedInState(v === true)}
                    className="h-4 w-4"
                  />
                  Keep me logged in on this device
                </label>
                <Button type="submit" disabled={busy} className="w-full gradient-primary text-primary-foreground font-bold">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Sign in"}
                </Button>
                <button
                  type="button"
                  onClick={onForgotPassword}
                  disabled={busy}
                  className="w-full text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                >
                  Forgot password?
                </button>
              </form>
            </TabsContent>

            <TabsContent value="signup" className="mt-4">
              <form onSubmit={onSignUp} className="space-y-3">
                <Field label="Email">
                  <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </Field>
                <Field label="Password (8+ chars)">
                  <Input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
                </Field>
                <Button type="submit" disabled={busy} className="w-full gradient-primary text-primary-foreground font-bold">
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create account"}
                </Button>
                <p className="text-[11px] text-muted-foreground text-center">
                  Only company-approved emails can register.
                </p>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-4 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
            <div className="h-px flex-1 bg-border/60" /> or <div className="h-px flex-1 bg-border/60" />
          </div>

          <Button type="button" variant="outline" className="w-full" onClick={onGoogle} disabled={busy}>
            Continue with Google
          </Button>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="grid gap-1.5"><Label className="text-xs">{label}</Label>{children}</div>;
}
