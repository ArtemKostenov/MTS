import { Eye, History, X } from "lucide-react";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";

export function BottomBar({
  title = "Предпросмотр версии",
  subtitle = "Вы просматриваете архивную версию документа.",
  onRestore,
  onClose,
  restoring = false,
}: {
  title?: string;
  subtitle?: string;
  onRestore?: () => void;
  onClose?: () => void;
  restoring?: boolean;
}) {
  return (
    <Card className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 flex-col gap-4 bg-slate-950 px-4 py-4 text-white shadow-panel sm:bottom-8 sm:w-auto sm:min-w-[720px] sm:flex-row sm:items-center sm:gap-6 sm:px-6">
      <div className="flex items-start gap-3 sm:items-center">
        <Eye className="h-4 w-4 text-violet-300" />
        <div>
          <div className="text-sm font-semibold">{title}</div>
          <div className="text-xs text-slate-300">{subtitle}</div>
        </div>
      </div>
      <div className="flex w-full gap-3 sm:ml-auto sm:w-auto">
        <Button type="button" variant="primary" size="sm" className="flex-1 sm:flex-none" iconLeft={<History className="h-4 w-4" />} onClick={onRestore} disabled={!onRestore || restoring}>
          {restoring ? "Восстанавливаем…" : "Восстановить"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="flex-1 bg-white/10 text-white hover:bg-white/15 hover:text-white sm:flex-none"
          iconLeft={<X className="h-4 w-4" />}
          onClick={onClose}
        >
          Закрыть
        </Button>
      </div>
    </Card>
  );
}
