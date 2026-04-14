import { CheckCircle2, Sparkles, WandSparkles } from "lucide-react";
import { Badge } from "@/components/primitives/Badge";
import { Card } from "@/components/primitives/Card";

const checklist = [
  "Автосохранение и локальный черновик",
  "Комментарии, ответы и история",
  "Backlinks и поиск страниц",
  "Вставка таблиц и preview по view",
  "AI assist через backend proxy",
  "Revisions с preview и restore",
  "WebSocket collaboration",
];

const shortcuts = ["`/` slash-menu", "`[[` page mention", "`Cmd/Ctrl+S` сохранить", "`Cmd/Ctrl+K` быстрый поиск"];

export function DemoReadinessCard() {
  return (
    <Card className="overflow-hidden bg-slate-950 p-5 text-white shadow-panel">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Sparkles className="h-4 w-4 text-violet-300" />
            Demo readiness
          </div>
          <div className="mt-2 text-xl font-semibold">Сценарий защиты уже собран в интерфейсе</div>
        </div>
        <Badge variant="success" className="bg-white/10 text-white">
          Почти ready
        </Badge>
      </div>

      <div className="mt-5 space-y-2">
        {checklist.map((item) => (
          <div key={item} className="flex items-start gap-3 rounded-2xl bg-white/5 px-4 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <div className="text-sm text-slate-200">{item}</div>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-2xl bg-white/5 px-4 py-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <WandSparkles className="h-4 w-4 text-violet-300" />
          Быстрые команды для демо
        </div>
        <div className="flex flex-wrap gap-2">
          {shortcuts.map((shortcut) => (
            <span key={shortcut} className="rounded-full bg-white/10 px-3 py-2 text-xs text-slate-200">
              {shortcut}
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}
