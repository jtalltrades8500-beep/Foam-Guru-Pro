import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

/** For UI-level conditional rendering (hide prices, etc.). Follows the view toggle. */
export function useIsOwner() {
  const { state } = useStore();
  return state.role === "owner" || state.role === "super_admin";
}

/** True if the signed-in user is a super admin. */
export function useIsSuperAdmin() {
  const { state } = useStore();
  return state.actualRole === "super_admin";
}

/** Current view (may differ from actual role when super admin previews Field view). */
export function useViewRole() {
  const { state } = useStore();
  return state.role;
}

export function OwnerOnly({ children }: { children: React.ReactNode }) {
  const { state, set } = useStore();
  const isOwner = state.actualRole === "owner" || state.actualRole === "super_admin";
  if (!isOwner) {
    return (
      <Card className="p-8 border-border/50 text-center max-w-lg mx-auto mt-8">
        <div className="mx-auto grid place-items-center h-12 w-12 rounded-xl bg-primary/10 text-primary mb-3">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold">Restricted</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Financial and admin views are only visible to Owners and Super Admins.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link to="/">Back to overview</Link>
        </Button>
      </Card>
    );
  }
  // Super admin previewing as field — still allow access, but hint they're in Field view.
  if (state.actualRole === "super_admin" && state.role === "field") {
    return (
      <>
        <div className="mb-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs flex items-center gap-3">
          <Lock className="h-3.5 w-3.5 text-primary" />
          <span className="flex-1">You're previewing Field view. Financial data is hidden for field techs, but you can still see it.</span>
          <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => set((s) => ({ ...s, role: "super_admin" }))}>
            Exit preview
          </Button>
        </div>
        {children}
      </>
    );
  }
  return <>{children}</>;
}
