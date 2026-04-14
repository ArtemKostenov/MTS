import { ExternalLink, RefreshCcw, TableProperties } from "lucide-react";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import type { EmbeddedTable } from "@/types/wiki";
import { cn } from "@/utils/cn";

const statusMap = {
  synced: "bg-emerald-50 text-emerald-700",
  stale: "bg-amber-50 text-amber-700",
  loading: "bg-slate-100 text-slate-600",
  deleted: "bg-rose-50 text-rose-700",
  "no-access": "bg-rose-50 text-rose-700",
  empty: "bg-slate-100 text-slate-600",
};

const statusLabel = {
  synced: "Синхронизировано",
  stale: "Данные устарели",
  loading: "Обновляется",
  deleted: "Источник удален",
  "no-access": "Нет доступа",
  empty: "Таблица пуста",
};

export function EmbeddedTableBlock({
  table,
  onRefresh,
}: {
  table: EmbeddedTable;
  onRefresh?: () => void;
}) {
  const isProblem = table.status === "deleted" || table.status === "no-access";
  const isEmpty = table.status === "empty";
  const isLoading = table.status === "loading";
  const visibleColumns = table.columns.length > 0 ? table.columns.map((column) => column.name) : table.rows[0] ? Object.keys(table.rows[0].cells) : ["Поле 1", "Поле 2", "Поле 3", "Поле 4"];

  return (
    <Card className="mt-10 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-white">{table.badge}</span>
          <div>
            <div className="text-lg font-semibold text-ink">{table.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <div className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-medium", statusMap[table.status])}>{statusLabel[table.status]}</div>
              {table.viewName && <div className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{table.viewName}</div>}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" iconLeft={<RefreshCcw className="h-4 w-4" />} onClick={onRefresh}>
            Обновить
          </Button>
          <Button variant="secondary" size="sm" iconLeft={<ExternalLink className="h-4 w-4" />}>
            Открыть
          </Button>
        </div>
      </div>

      {isProblem ? (
        <Card className="border-dashed border-rose-200 bg-rose-50 px-6 py-10 text-center shadow-none">
          <div className="text-lg font-semibold text-rose-700">Таблица-источник больше недоступна</div>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-rose-600">
            Связанный блок данных MWS Tables был удален владельцем или текущему пользователю больше не хватает прав доступа.
          </p>
        </Card>
      ) : isEmpty ? (
        <Card tone="soft" className="border border-dashed border-line px-6 py-10 text-center shadow-none">
          <div className="text-lg font-semibold text-ink">В таблице пока нет preview строк</div>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500">Backend вернул пустое представление или в таблице пока нет данных.</p>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line">
          <div className="grid min-w-[620px] bg-slate-50 text-sm font-semibold text-slate-500" style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(160px, 1fr))` }}>
            {visibleColumns.map((column) => (
              <div key={column} className="px-4 py-3">
                {column}
              </div>
            ))}
          </div>

          {isLoading
            ? [...Array(3)].map((_, index) => (
                <div key={index} className="grid min-w-[620px] border-t border-line text-sm" style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(160px, 1fr))` }}>
                  {visibleColumns.map((column) => (
                    <div key={`${index}-${column}`} className="px-4 py-3">
                      <div className="h-5 animate-pulse rounded-full bg-slate-100" />
                    </div>
                  ))}
                </div>
              ))
            : table.rows.map((row) => (
                <div key={row.id} className="grid min-w-[620px] border-t border-line text-sm" style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(160px, 1fr))` }}>
                  {visibleColumns.map((column) => (
                    <div key={`${row.id}-${column}`} className="px-4 py-3 text-slate-700">
                      {row.cells[column] || "—"}
                    </div>
                  ))}
                </div>
              ))}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
        <TableProperties className="h-4 w-4" />
        {table.rows.length > 0 ? "Таблица показывает реальные строки из backend API." : "Таблица встроена как live-объект MWS Tables и ждет данных выбранного представления."}
      </div>
    </Card>
  );
}
