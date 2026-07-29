import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";

export function KpiCard({
  label, value, delta, icon: Icon, tone = "default", hint,
}: {
  label: string;
  value: string;
  delta?: number;
  icon?: LucideIcon;
  tone?: "default" | "primary" | "secondary" | "danger";
  hint?: string;
}) {
  const toneCls = {
    default: "text-foreground",
    primary: "text-primary",
    secondary: "text-secondary",
    danger: "text-danger",
  }[tone];
  return (
    <Card className="gradient-surface border-border/50 p-4 shadow-elev">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        {Icon && (
          <div className={cn("grid place-items-center h-8 w-8 rounded-lg", tone === "primary" ? "bg-primary/15 text-primary" : tone === "secondary" ? "bg-secondary/15 text-secondary" : tone === "danger" ? "bg-danger/15 text-danger" : "bg-accent/50 text-muted-foreground")}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className={cn("mt-3 text-2xl font-black tracking-tight", toneCls)}>{value}</div>
      {(delta !== undefined || hint) && (
        <div className="mt-1 flex items-center gap-2 text-xs">
          {delta !== undefined && (
            <span className={cn("inline-flex items-center gap-1", delta >= 0 ? "text-ready" : "text-danger")}>
              {delta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {Math.abs(delta).toFixed(1)}%
            </span>
          )}
          {hint && <span className="text-muted-foreground truncate">{hint}</span>}
        </div>
      )}
    </Card>
  );
}
