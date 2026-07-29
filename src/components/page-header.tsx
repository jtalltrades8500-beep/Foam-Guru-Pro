import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export function PageHeader({
  title, subtitle, actions, className,
}: { title: string; subtitle?: string; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 mb-5", className)}>
      <div className="min-w-0">
        <h1 className="text-2xl md:text-3xl font-black tracking-tight truncate">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 justify-end">{actions}</div>}
    </div>
  );
}
