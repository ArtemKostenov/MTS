import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

export function InputShell({
  icon,
  children,
  className,
}: {
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-400", className)}>
      {icon}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
