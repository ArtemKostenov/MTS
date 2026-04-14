import type { NodeViewProps } from "@tiptap/react";
import { NodeViewWrapper } from "@tiptap/react";
import { RefreshCcw, Trash2 } from "lucide-react";

function getVisibleColumns(columns: Array<{ id?: string; name?: string }> = [], rows: Array<{ cells?: Record<string, string> }> = []) {
  if (columns.length > 0) {
    return columns.map((column, index) => column.name || column.id || `Поле ${index + 1}`);
  }

  const firstRow = rows[0];
  return firstRow ? Object.keys(firstRow.cells ?? {}) : ["Поле 1", "Поле 2", "Поле 3"];
}

export function TableEmbedNodeView({ node, editor, deleteNode, extension }: NodeViewProps) {
  const attrs = node.attrs as {
    embedId?: string;
    id?: string;
    title?: string;
    badge?: string;
    status?: string;
    viewId?: string | null;
    viewName?: string | null;
    updatedAt?: string | null;
    columns?: Array<{ id?: string; name?: string; type?: string }>;
    rows?: Array<{ id?: string; cells?: Record<string, string> }>;
  };

  const visibleColumns = getVisibleColumns(attrs.columns, attrs.rows);
  const rows = Array.isArray(attrs.rows) ? attrs.rows : [];
  const isEditable = editor.isEditable;
  const onRefreshTable = extension.options.onRefreshTable as ((embedId: string, tableId: string, title: string, viewId?: string | null) => void) | undefined;
  const onUpdateCell = extension.options.onUpdateCell as
    | ((embedId: string, tableId: string, recordId: string, columnName: string, value: string, title: string, viewId?: string | null) => void)
    | undefined;

  return (
    <NodeViewWrapper className="my-6">
      <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-slate-50 px-4 py-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2">
              <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">{attrs.badge || "MWS Tables"}</span>
              {attrs.viewName ? <span className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-500">{attrs.viewName}</span> : null}
            </div>
            <div className="mt-2 text-base font-semibold text-ink">{attrs.title || "Таблица"}</div>
            {attrs.updatedAt ? <div className="mt-1 text-xs text-slate-400">Обновлено: {attrs.updatedAt}</div> : null}
          </div>
          {isEditable ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => attrs.embedId && attrs.id && attrs.title && onRefreshTable?.(attrs.embedId, attrs.id, attrs.title, attrs.viewId)}
                className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-accent hover:text-accent"
              >
                <RefreshCcw className="h-4 w-4" />
                Обновить
              </button>
              <button
                type="button"
                onClick={() => deleteNode()}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-600 transition hover:border-rose-200"
              >
                <Trash2 className="h-4 w-4" />
                Удалить
              </button>
            </div>
          ) : null}
        </div>

        <div className="overflow-x-auto">
          <div className="grid min-w-[520px] bg-slate-50 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500" style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(140px, 1fr))` }}>
            {visibleColumns.map((column) => (
              <div key={column} className="px-4 py-3">
                {column}
              </div>
            ))}
          </div>
          {(rows.length > 0 ? rows : [{ id: "empty-row", cells: {} }]).map((row) => (
            <div key={row.id} className="grid min-w-[520px] border-t border-line text-sm" style={{ gridTemplateColumns: `repeat(${visibleColumns.length}, minmax(140px, 1fr))` }}>
              {visibleColumns.map((column) => (
                <div key={`${row.id}-${column}`} className="px-4 py-3 text-slate-700">
                  {isEditable ? (
                    <button
                      type="button"
                      className="w-full text-left outline-none hover:text-accent"
                      onDoubleClick={() => {
                        const currentValue = row.cells?.[column] || "";
                        const nextValue = window.prompt(`Изменить значение (${column})`, currentValue);
                        if (nextValue === null || nextValue === currentValue) {
                          return;
                        }
                        if (!attrs.embedId || !attrs.id || !attrs.title) {
                          return;
                        }
                        onUpdateCell?.(attrs.embedId, attrs.id, row.id, column, nextValue, attrs.title, attrs.viewId);
                      }}
                    >
                      {row.cells?.[column] || "—"}
                    </button>
                  ) : (
                    row.cells?.[column] || "—"
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </NodeViewWrapper>
  );
}
