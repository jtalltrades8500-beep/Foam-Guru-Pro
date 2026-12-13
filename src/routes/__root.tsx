import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet, createRootRouteWithContext, useRouter, useRouterState,
  HeadContent, Scripts,
} from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { StoreProvider, useStore } from "@/lib/store";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { PublicLanding } from "@/components/public-landing";
import { supabase } from "@/integrations/supabase/client";
import { claimMyRole } from "@/lib/allowlist.functions";
import { enforceSessionPersistence } from "@/lib/session-persistence";
import { Loader2, Shield } from "lucide-react";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-black text-primary">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">This route isn't part of Foam Guru.</p>
        <a href="/dashboard" className="mt-6 inline-flex items-center rounded-md gradient-primary text-primary-foreground px-4 py-2 text-sm font-semibold">Back to dashboard</a>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Something didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">Try again or head back to the dashboard.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="rounded-md gradient-primary text-primary-foreground px-4 py-2 text-sm font-semibold">Try again</button>
          <a href="/dashboard" className="rounded-md border border-border px-4 py-2 text-sm">Dashboard</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Foam Guru Pro - Spray Foam Operations Software" },
      { name: "description", content: "Run spray foam estimates, jobs, crews, material tracking, reporting, and field workflows from one operations dashboard." },
      { name: "theme-color", content: "#0e1626" },
      { property: "og:title", content: "Foam Guru Pro" },
      { property: "og:description", content: "Spray foam operations software for estimates, jobs, crews, materials, reporting, and field workflows." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Foam Guru Pro" },
      { name: "twitter:description", content: "Spray foam operations software for estimates, jobs, crews, materials, reporting, and field workflows." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/ea27f6b0-eb27-4d98-bba2-3a28302221e2/id-preview-a8fa1f32--0f67eb83-f913-4550-9b7b-a8662ca0f2b2.lovable.app-1784455740864.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/ea27f6b0-eb27-4d98-bba2-3a28302221e2/id-preview-a8fa1f32--0f67eb83-f913-4550-9b7b-a8662ca0f2b2.lovable.app-1784455740864.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (path === "/") {
    return (
      <QueryClientProvider client={queryClient}>
        <PublicLanding />
        <Toaster richColors position="top-right" />
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider>
        <AuthGate>
          <Outlet />
        </AuthGate>
        <Toaster richColors position="top-right" />
      </StoreProvider>
    </QueryClientProvider>
  );
}

type Phase = "loading" | "anon" | "authed" | "error";

function withTimeout<T>(promise: PromiseLike<T>, milliseconds = 8000): Promise<T> {
  return Promise.race([
    Promise.resolve(promise),
    new Promise<T>((_, reject) => {
      window.setTimeout(() => reject(new Error("The sign-in check timed out.")), milliseconds);
    }),
  ]);
}

function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { set } = useStore();
  const setRef = useRef(set);
  const routerRef = useRef(router);
  useEffect(() => { setRef.current = set; routerRef.current = router; });
  const [phase, setPhase] = useState<Phase>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);


  // Session watcher + role sync
  useEffect(() => {
    let cancelled = false;

    async function apply(user: { id: string; email?: string | null } | null) {
      if (cancelled) return;
      if (!user) {
        setEmail(null);
        setAuthError(null);
        setPhase("anon");
        return;
      }
      setPhase("loading");
      setAuthError(null);
      const userEmail = user.email ?? null;
      setEmail(userEmail);
      try {
        const result = await withTimeout(
          supabase.from("user_roles").select("role").eq("user_id", user.id),
        );
        if (result.error) throw result.error;
        let role = result.data?.[0]?.role as "super_admin" | "owner" | "field" | undefined;
        if (!role) {
          const claimed = await withTimeout(claimMyRole());
          if (claimed.role) role = claimed.role;
        }
        if (!role) {
          setAuthError("This account does not have access yet. Ask the owner to send you an invite.");
          setPhase("error");
          return;
        }
        if (cancelled) return;
        setRef.current((s) => ({ ...s, role, actualRole: role }));
        setPhase("authed");
      } catch {

        if (cancelled) return;
        setAuthError("We couldn't finish signing you in. Check your connection and try again.");
        setPhase("error");
      }
    }

    void enforceSessionPersistence().then(() =>
      supabase.auth.getUser().then(({ data, error }) => {
        if (error) void apply(null);
        else void apply(data.user);
      }),
    );
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      routerRef.current.invalidate();
      // Keep the auth callback synchronous; authenticated requests inside it can deadlock.
      window.setTimeout(() => { void apply(session?.user ?? null); }, 0);
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, [retryKey]);


  // Redirect logic
  useEffect(() => {
    if (phase === "loading") return;
    const isPublic = path === "/auth" || path === "/reset-password";
    if (phase === "anon" && !isPublic) {
      router.navigate({ to: "/auth" });
    } else if (phase === "authed" && path === "/auth") {
      router.navigate({ to: "/dashboard" });
    }
  }, [phase, path, router]);

  if (phase === "loading") {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="grid place-items-center h-11 w-11 rounded-xl gradient-primary shadow-glow">
            <Shield className="h-6 w-6 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="min-h-screen grid place-items-center bg-background px-4">
        <div className="w-full max-w-sm text-center">
          <div className="mx-auto grid place-items-center h-11 w-11 rounded-xl gradient-primary shadow-glow">
            <Shield className="h-6 w-6 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <h1 className="mt-4 text-lg font-bold">Sign-in needs attention</h1>
          <p className="mt-2 text-sm text-muted-foreground">{authError}</p>
          <div className="mt-5 grid gap-2">
            <Button onClick={() => { setPhase("loading"); setRetryKey((key) => key + 1); }}>
              Try again
            </Button>
            <Button
              variant="outline"
              onClick={async () => {
                await supabase.auth.signOut();
                setPhase("anon");
                router.navigate({ to: "/auth", replace: true });
              }}
            >
              Use a different account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Public routes render bare (their own layout)
  if (path === "/auth" || path === "/reset-password") return <>{children}</>;

  if (phase === "anon") {
    return (
      <div className="min-h-screen grid place-items-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Print routes render bare (no shell chrome) so they're print-friendly
  if (path.startsWith("/print/")) return <>{children}</>;

  return <AppShell userEmail={email}>{children}</AppShell>;
}
