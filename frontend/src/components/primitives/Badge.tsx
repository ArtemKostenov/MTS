import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type BadgeVariant = "accent" | "neutral" | "success" | "warning" | "danger";

const variantClasses: Record<BadgeVariant, string> = {
  accent: "bg-accentSoft text-accent",
  neutral: "bg-slate-100 text-slate-500",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-rose-50 text-rose-700",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em]", variantClasses[variant], className)}>
      {children}
    </div>
  );
}
