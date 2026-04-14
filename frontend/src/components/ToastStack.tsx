import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { Card } from "@/components/primitives/Card";
import { cn } from "@/utils/cn";

export type ToastItem = {
  id: string;
  title: string;
  description?: string;
  tone?: "success" | "info" | "warning";
};

const iconMap = {
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
} as const;

const toneMap = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-slate-200 bg-white text-slate-700",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
} as const;

export function ToastStack({ items }: { items: ToastItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed right-4 top-20 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-3">
      {items.map((item) => {
        const tone = item.tone ?? "info";
        const Icon = iconMap[tone];

        return (
          <Card key={item.id} className={cn("border px-4 py-4 shadow-panel", toneMap[tone])}>
            <div className="flex items-start gap-3">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold">{item.title}</div>
                {item.description && <div className="mt-1 text-sm opacity-90">{item.description}</div>}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
