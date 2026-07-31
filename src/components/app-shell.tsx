import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, Briefcase, HardHat, FileText, Users, Package,
  Building2, BarChart3, MessagesSquare, Settings, Shield, Bell, DollarSign, Calendar, LogOut, UserSquare2, MoreHorizontal, GraduationCap,
} from "lucide-react";
import { buildReminders } from "@/lib/reminders";
import { useState } from "react";
import { useStore, type Role } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { FoamGuruBubble } from "@/components/foam-guru-bubble";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";


const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, ownerOnly: false },
  { to: "/jobs", label: "Jobs", icon: Briefcase, ownerOnly: false },
  { to: "/calendar", label: "Calendar", icon: Calendar, ownerOnly: false },
  { to: "/field", label: "Field", icon: HardHat, ownerOnly: false },
  { to: "/estimates", label: "Estimates", icon: FileText, ownerOnly: true },
  { to: "/crew", label: "Crew", icon: Users, ownerOnly: true },
  { to: "/employees", label: "Employees", icon: UserSquare2, ownerOnly: true },
  { to: "/materials", label: "Materials", icon: Package, ownerOnly: false },
  { to: "/customers", label: "Customers", icon: Building2, ownerOnly: true },
  { to: "/reports", label: "Reports", icon: BarChart3, ownerOnly: true },
  { to: "/profit", label: "Profit", icon: DollarSign, ownerOnly: true },
  { to: "/ai", label: "Foam Guru AI", icon: MessagesSquare, ownerOnly: false },
  { to: "/training", label: "Academy", icon: GraduationCap, ownerOnly: false },
  { to: "/reminders", label: "Reminders", icon: Bell, ownerOnly: false },
  { to: "/settings", label: "Settings", icon: Settings, ownerOnly: true },
];


function roleLabel(r: Role) {
  if (r === "super_admin") return "Super Admin";
  if (r === "owner") return "Owner / Office";
  if (r === "apprentice") return "Apprentice";
  return "Field Tech";
}
function roleInitials(r: Role) {
  if (r === "super_admin") return "SA";
  if (r === "owner") return "OW";
  if (r === "apprentice") return "AP";
  return "FT";
}
function roleBadgeClass(r: Role) {
  if (r === "super_admin") return "bg-primary/20 text-primary";
  if (r === "owner") return "bg-secondary/20 text-secondary";
  if (r === "apprentice") return "bg-caution/20 text-caution";
  return "bg-accent text-foreground";
}

export function AppShell({ children, userEmail }: { children: React.ReactNode; userEmail?: string | null }) {
  const { state, set } = useStore();
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [online, setOnline] = useState(true);

  useHookOnline(setOnline);

  const viewIsOwner = state.role === "owner" || state.role === "super_admin";
  const nav = NAV.filter((n) => !n.ownerOnly || viewIsOwner);
  const mobilePrimary = nav.filter((n) => n.to !== "/reminders").slice(0, 4);
  const mobileMore = nav.filter((n) => !mobilePrimary.some((m) => m.to === n.to));
  const [moreOpen, setMoreOpen] = useState(false);

  const reminders = buildReminders({
    jobs: state.jobs, equipment: state.equipment, materials: state.materials,
    products: state.products, customers: state.customers, crew: state.crew,
    employees: state.employees, apprenticeProgress: state.apprenticeProgress,
  });
  const urgentCount = reminders.filter((r) => r.severity !== "info").length;
  const isSuperAdmin = state.actualRole === "super_admin";

  async function handleSignOut() {
    await supabase.auth.signOut();
    set((s) => ({ ...s, role: "field", actualRole: "field" }));
    router.navigate({ to: "/auth" });
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sidebar (desktop) */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-60 flex-col border-r border-border/60 gradient-surface z-40">
        <div className="flex items-center gap-2 px-5 pt-5 pb-4">
          <div className="grid place-items-center h-9 w-9 rounded-xl gradient-primary shadow-glow">
            <Shield className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black tracking-wide leading-none">FOAM GURU</div>
            <div className="text-[10px] text-muted-foreground mt-0.5 truncate">{state.companyName}</div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {nav.map((n) => {
            const active = n.to === "/dashboard" ? path === "/dashboard" : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-primary/15 text-primary shadow-glow"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                )}
              >
                <n.icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{n.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-border/60">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={cn("h-2 w-2 rounded-full", online ? "bg-ready" : "bg-caution")} />
            {online ? "Online — synced" : "Offline — queued"}
          </div>
          <div className="text-[10px] text-muted-foreground mt-1">v0.1 · Demo Mode</div>
        </div>
      </aside>

      {/* Top bar */}
      <header className="md:pl-60 sticky top-0 z-30 backdrop-blur-md bg-background/80 border-b border-border/60">
        <div className="flex items-center gap-3 h-14 px-4 md:px-6">
          <div className="md:hidden flex items-center gap-2">
            <div className="grid place-items-center h-8 w-8 rounded-lg gradient-primary">
              <Shield className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
            </div>
            <span className="text-sm font-black tracking-wide">FOAM GURU</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/reminders" aria-label="Reminders" className="relative inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-accent/50 text-muted-foreground hover:text-foreground">
              <Bell className="h-4 w-4" />
              {urgentCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[9px] font-black grid place-items-center">
                  {urgentCount > 9 ? "9+" : urgentCount}
                </span>
              )}
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2">
                  <div className={cn("h-7 w-7 rounded-full grid place-items-center text-[10px] font-bold", roleBadgeClass(state.role))}>
                    {roleInitials(state.role)}
                  </div>
                  <span className="hidden sm:inline text-xs">{roleLabel(state.role)}</span>
                  {isSuperAdmin && state.role !== "super_admin" && (
                    <Badge variant="outline" className="hidden sm:inline-flex text-[9px] py-0 h-4 border-primary/40 text-primary">preview</Badge>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="truncate">{userEmail ?? "Signed in"}</DropdownMenuLabel>
                <DropdownMenuItem disabled className="text-xs text-muted-foreground flex items-center gap-2">
                  <Badge className={cn("text-[9px]", roleBadgeClass(state.actualRole))}>{roleLabel(state.actualRole)}</Badge>
                  {isSuperAdmin && state.role !== state.actualRole && <span className="text-[10px]">viewing as {roleLabel(state.role)}</span>}
                </DropdownMenuItem>
                {isSuperAdmin && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-[10px] uppercase tracking-wide text-muted-foreground">Switch view</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => set((s) => ({ ...s, role: "super_admin" }))}>
                      <Shield className="h-4 w-4" /> Super Admin view
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => set((s) => ({ ...s, role: "owner" }))}>
                      <Building2 className="h-4 w-4" /> Owner / Office view
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => set((s) => ({ ...s, role: "field" }))}>
                      <HardHat className="h-4 w-4" /> Field Tech view
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => set((s) => ({ ...s, role: "apprentice" }))}>
                      <GraduationCap className="h-4 w-4" /> Apprentice view
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled>{state.companyName}</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="md:pl-60 pb-24 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-4 md:py-6">
          {children}
        </div>
      </main>

      {/* Floating Foam Guru AI bubble */}
      <FoamGuruBubble />

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur-md">
        <div className="grid grid-cols-5">
          {mobilePrimary.map((n) => {
            const active = n.to === "/dashboard" ? path === "/dashboard" : path.startsWith(n.to);
            return (
              <Link
                key={n.to}
                to={n.to}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 py-2.5 min-h-14 text-[10px]",
                  active ? "text-primary" : "text-muted-foreground",
                )}
              >
                <n.icon className="h-5 w-5" />
                <span className="truncate max-w-full px-1">{n.label}</span>
              </Link>
            );
          })}
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex flex-col items-center justify-center gap-1 py-2.5 min-h-14 text-[10px] text-muted-foreground"
              >
                <MoreHorizontal className="h-5 w-5" />
                <span>More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
              <SheetHeader><SheetTitle>More</SheetTitle></SheetHeader>
              <div className="grid grid-cols-3 gap-2 mt-4">
                {mobileMore.map((n) => {
                  const active = path.startsWith(n.to);
                  return (
                    <Link
                      key={n.to}
                      to={n.to}
                      onClick={() => setMoreOpen(false)}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 py-4 rounded-xl border text-xs",
                        active
                          ? "border-primary/40 bg-primary/10 text-primary"
                          : "border-border/60 bg-surface-2 text-foreground",
                      )}
                    >
                      <n.icon className="h-5 w-5" />
                      <span className="truncate max-w-full px-1">{n.label}</span>
                    </Link>
                  );
                })}
              </div>
            </SheetContent>
          </Sheet>
        </div>

      </nav>
    </div>
  );
}

function useHookOnline(setOnline: (v: boolean) => void) {
  useOnMount(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  });
}

function useOnMount(fn: () => void | (() => void)) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffectOnce(fn);
}

// separated to keep imports tidy
import { useEffect as useEffectOnce } from "react";
