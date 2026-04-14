import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  tone?: "default" | "soft" | "panel";
}

const toneClasses = {
  default: "border border-line bg-white shadow-sm",
  soft: "bg-slate-50",
  panel: "border border-white/80 bg-white/70 shadow-sm backdrop-blur",
};

export function Card({ children, className, tone = "default", ...props }: CardProps) {
  return (
    <div className={cn("rounded-[28px]", toneClasses[tone], className)} {...props}>
      {children}
    </div>
  );
}
