import { GitCompareArrows } from "lucide-react";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";

export function DraftConflictCard() {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <div className="rounded-full bg-amber-50 p-3 text-amber-700">
          <GitCompareArrows className="h-5 w-5" />
        </div>
        <div>
          <div className="text-lg font-semibold text-ink">Обнаружен конфликт черновиков</div>
          <div className="mt-1 text-sm text-slate-500">Локальная версия и версия на сервере расходятся по содержимому.</div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="text-sm font-semibold text-ink">Локальная версия</div>
          <div className="mt-1 text-xs text-slate-400">Изменено 2 минуты назад</div>
          <p className="mt-3 text-sm leading-6 text-slate-600">Содержит 142 новых слова и несинхронизированные правки в блоке стратегии.</p>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4">
          <div className="text-sm font-semibold text-ink">Серверная версия</div>
          <div className="mt-1 text-xs text-slate-400">Обновлено командой 30 секунд назад</div>
          <p className="mt-3 text-sm leading-6 text-slate-600">Содержит актуальные правки по комментариям и обновленный статус таблицы.</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Button variant="primary">Восстановить локальную версию</Button>
        <Button variant="secondary">Оставить серверную версию</Button>
        <Button variant="ghost">Сравнить вручную</Button>
      </div>
    </Card>
  );
}
