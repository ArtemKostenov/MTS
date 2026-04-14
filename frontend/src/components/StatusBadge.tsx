import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, LoaderCircle, WifiOff } from "lucide-react";
import { Badge } from "@/components/primitives/Badge";
import type { SaveStatus } from "@/types/wiki";
import { cn } from "@/utils/cn";

const config: Record<
  SaveStatus,
  { label: string; icon: ReactNode; variant: "success" | "neutral" | "warning" | "danger" }
> = {
  saved: {
    label: "Сохранено",
    icon: <CheckCircle2 className="h-4 w-4" />,
    variant: "success",
  },
  saving: {
    label: "Сохраняется",
    icon: <LoaderCircle className="h-4 w-4 animate-spin" />,
    variant: "neutral",
  },
  offline: {
    label: "Оффлайн",
    icon: <WifiOff className="h-4 w-4" />,
    variant: "warning",
  },
  error: {
    label: "Ошибка синхронизации",
    icon: <AlertTriangle className="h-4 w-4" />,
    variant: "danger",
  },
};

export function StatusBadge({ status }: { status: SaveStatus }) {
  const item = config[status];

  return (
    <Badge variant={item.variant} className={cn("py-1 normal-case tracking-normal text-sm font-medium", status === "error" && "pr-4")}>
      {item.icon}
      <span>{item.label}</span>
    </Badge>
  );
}
