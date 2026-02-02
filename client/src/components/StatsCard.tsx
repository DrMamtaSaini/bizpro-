import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  trend?: string;
  variant?: "default" | "success" | "destructive" | "warning";
  className?: string;
}

export function StatsCard({ title, value, icon, trend, variant = "default", className }: StatsCardProps) {
  const variants = {
    default: "bg-card border-border/50 text-foreground",
    success: "bg-success/10 border-success/20 text-success-foreground",
    destructive: "bg-destructive/10 border-destructive/20 text-destructive-foreground",
    warning: "bg-warning/10 border-warning/20 text-warning-foreground",
  };

  const iconVariants = {
    default: "bg-primary/10 text-primary",
    success: "bg-success text-white",
    destructive: "bg-destructive text-white",
    warning: "bg-warning text-yellow-900",
  };

  return (
    <div className={cn(
      "relative overflow-hidden rounded-2xl p-6 border shadow-sm transition-all hover:shadow-md",
      variants[variant],
      className
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-80 mb-1">{title}</p>
          <h3 className={cn("text-2xl font-bold font-display", variant === 'success' ? "text-emerald-700 dark:text-emerald-300" : variant === 'destructive' ? "text-red-700 dark:text-red-300" : "")}>{value}</h3>
          {trend && <p className="text-xs mt-2 opacity-70">{trend}</p>}
        </div>
        <div className={cn("p-3 rounded-xl", iconVariants[variant])}>
          {icon}
        </div>
      </div>
    </div>
  );
}
