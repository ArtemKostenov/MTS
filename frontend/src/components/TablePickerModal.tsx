import { LoaderCircle, Search } from "lucide-react";
import { BaseModal } from "@/components/BaseModal";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import { InputShell } from "@/components/primitives/InputShell";
import type { EmbeddedTable, TableOption, TableViewOption } from "@/types/wiki";
import { cn } from "@/utils/cn";

export function TablePickerModal({
  searchValue,
  onSearchChange,
  tables,
  selectedId,
  selectedTable,
  selectedPreview,
  views,
  selectedViewId,
  onViewChange,
  onSelect,
  onClose,
  onConfirm,
  isLoading,
  previewLoading,
  errorMessage,
  previewError,
}: {
  searchValue: string;
  onSearchChange: (value: string) => void;
  tables: TableOption[];
  selectedId: string;
  selectedTable: TableOption | null;
  selectedPreview: EmbeddedTable | null;
  views: TableViewOption[];
  selectedViewId: string;
  onViewChange: (value: string) => void;
  onSelect: (id: string) => void;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  previewLoading: boolean;
  errorMessage: string | null;
  previewError: string | null;
}) {
  return (
    <BaseModal title="Вставить таблицу" onClose={onClose}>
      <div className="grid xl:grid-cols-[280px_1fr]">
        <div className="border-b border-line p-5 xl:border-b-0 xl:border-r xl:p-6">
          <InputShell icon={<Search className="h-4 w-4 text-slate-400" />}>
            <input
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Поиск таблиц…"
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />
          </InputShell>

          {isLoading ? (
            <div className="mt-5 space-y-2">
              {[...Array(4)].map((_, index) => (
                <Card key={index} className="p-4">
                  <div className="h-4 w-2/3 animate-pulse rounded-full bg-slate-100" />
                  <div className="mt-3 h-3 w-1/2 animate-pulse rounded-full bg-slate-100" />
                </Card>
              ))}
            </div>
          ) : errorMessage ? (
            <Card className="mt-5 p-5 text-sm leading-6 text-rose-700" tone="soft">
              {errorMessage}
            </Card>
          ) : tables.length > 0 ? (
            <div className="mt-5 space-y-2">
              {tables.map((table) => (
                <button
                  key={table.id}
                  type="button"
                  onClick={() => onSelect(table.id)}
                  className={cn(
                    "w-full rounded-2xl border px-4 py-4 text-left transition",
                    selectedId === table.id ? "border-accent bg-accentSoft" : "border-transparent bg-white hover:border-line hover:bg-slate-50",
                  )}
                >
                  <div className="text-sm font-semibold text-ink">{table.title}</div>
                  <div className="mt-1 text-xs text-slate-400">{table.updatedAt}</div>
                </button>
              ))}
            </div>
          ) : (
            <Card className="mt-5 p-5 text-sm leading-6 text-slate-500" tone="soft">
              Таблицы не найдены. Проверьте `VITE_TABLES_SPACE_ID`, `VITE_TABLES_AUTH_TOKEN` и строку поиска.
            </Card>
          )}
        </div>

        <div className="p-5 xl:p-6">
          <div className="text-lg font-semibold text-ink">Предпросмотр</div>
          <div className="mt-2 text-sm text-slate-500">{selectedTable ? selectedTable.title : "Выберите таблицу в списке слева."}</div>

          {views.length > 0 && (
            <div className="mt-4">
              <label className="mb-2 block text-sm font-medium text-slate-600">Представление</label>
              <select
                value={selectedViewId}
                onChange={(event) => onViewChange(event.target.value)}
                className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-accent"
              >
                {views.map((view) => (
                  <option key={view.id} value={view.id}>
                    {view.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Card className="mt-6 p-6" tone="soft">
            {previewLoading ? (
              <div className="flex min-h-[220px] items-center justify-center text-slate-500">
                <LoaderCircle className="mr-3 h-5 w-5 animate-spin" />
                Загружаем preview таблицы…
              </div>
            ) : previewError ? (
              <div className="min-h-[220px] text-center text-sm leading-6 text-rose-700">{previewError}</div>
            ) : selectedPreview ? (
              <>
                <div className="rounded-2xl border border-white/70 bg-white px-5 py-4">
                  <div className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">MWS Tables</div>
                  <div className="mt-3 text-xl font-semibold text-ink">{selectedPreview.title}</div>
                  <div className="mt-2 text-sm text-slate-500">
                    {selectedPreview.viewName ? `Представление: ${selectedPreview.viewName}` : "Представление не выбрано"}
                  </div>
                </div>
                <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
                  <div className="grid min-w-[420px] bg-slate-50 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500" style={{ gridTemplateColumns: `repeat(${Math.max(selectedPreview.columns.length, 1)}, minmax(140px, 1fr))` }}>
                    {(selectedPreview.columns.length > 0 ? selectedPreview.columns : [{ id: "empty", name: "Нет колонок", type: "text" }]).map((column) => (
                      <div key={column.id} className="px-4 py-3">
                        {column.name}
                      </div>
                    ))}
                  </div>
                  {(selectedPreview.rows.length > 0 ? selectedPreview.rows : [{ id: "empty-row", cells: {} }]).slice(0, 4).map((row) => (
                    <div key={row.id} className="grid min-w-[420px] border-t border-line text-sm" style={{ gridTemplateColumns: `repeat(${Math.max(selectedPreview.columns.length, 1)}, minmax(140px, 1fr))` }}>
                      {(selectedPreview.columns.length > 0 ? selectedPreview.columns : [{ id: "empty", name: "Нет данных", type: "text" }]).map((column) => (
                        <div key={`${row.id}-${column.id}`} className="px-4 py-3 text-slate-600">
                          {row.cells[column.name] || row.cells[column.id] || "—"}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="min-h-[220px] text-center text-sm leading-6 text-slate-400">Предпросмотр станет доступен, когда backend вернет таблицу и ее представления.</div>
            )}
          </Card>

          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={onClose}>
              Отмена
            </Button>
            <Button type="button" variant="primary" onClick={onConfirm} disabled={!selectedTable || previewLoading}>
              Вставить в документ
            </Button>
          </div>
        </div>
      </div>
    </BaseModal>
  );
}
