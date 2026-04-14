import type { ReactNode } from "react";
import { Card } from "@/components/primitives/Card";

export function EmptyStateCard({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <Card className="border-dashed px-5 py-8 text-center">
      {icon ? <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accentSoft text-accent">{icon}</div> : null}
      <div className="text-lg font-semibold text-ink">{title}</div>
      <p className="mx-auto mt-2 max-w-[240px] text-sm leading-6 text-slate-500">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  );
}
