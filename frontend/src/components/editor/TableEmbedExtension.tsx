import { Node, mergeAttributes } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { TableEmbedNodeView } from "@/components/editor/TableEmbedNodeView";

export const TableEmbedExtension = Node.create({
  name: "tableEmbed",
  group: "block",
  atom: true,
  selectable: true,

  addOptions() {
    return {
      onRefreshTable: undefined as ((embedId: string, tableId: string, title: string, viewId?: string | null) => void) | undefined,
      onUpdateCell:
        undefined as
          | ((embedId: string, tableId: string, recordId: string, columnName: string, value: string, title: string, viewId?: string | null) => void)
          | undefined,
    };
  },

  addAttributes() {
    return {
      embedId: { default: "" },
      id: { default: "" },
      title: { default: "Таблица" },
      badge: { default: "MWS Tables" },
      status: { default: "synced" },
      viewId: { default: null },
      viewName: { default: null },
      updatedAt: { default: null },
      columns: { default: [] },
      rows: { default: [] },
    };
  },

  parseHTML() {
    return [{ tag: "div[data-table-embed]" }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(TableEmbedNodeView);
  },

  renderHTML({ HTMLAttributes }) {
    const title = typeof HTMLAttributes.title === "string" && HTMLAttributes.title ? HTMLAttributes.title : "Таблица";
    const badge = typeof HTMLAttributes.badge === "string" && HTMLAttributes.badge ? HTMLAttributes.badge : "MWS Tables";
    const viewName = typeof HTMLAttributes.viewName === "string" && HTMLAttributes.viewName ? HTMLAttributes.viewName : "Представление не выбрано";
    const updatedAt = typeof HTMLAttributes.updatedAt === "string" && HTMLAttributes.updatedAt ? `Обновлено: ${HTMLAttributes.updatedAt}` : "Данные таблицы встроены в документ";
    const embedId = typeof HTMLAttributes.embedId === "string" ? HTMLAttributes.embedId : "";
    const tableId = typeof HTMLAttributes.id === "string" ? HTMLAttributes.id : "";
    const viewId = typeof HTMLAttributes.viewId === "string" ? HTMLAttributes.viewId : "";
    const status = typeof HTMLAttributes.status === "string" ? HTMLAttributes.status : "synced";
    const columns = Array.isArray(HTMLAttributes.columns) ? HTMLAttributes.columns : [];
    const rows = Array.isArray(HTMLAttributes.rows) ? HTMLAttributes.rows : [];
    const visibleColumns =
      columns.length > 0
        ? columns.map((column, index) => {
            if (column && typeof column === "object") {
              const name = (column as { name?: unknown; id?: unknown }).name;
              const id = (column as { id?: unknown }).id;
              if (typeof name === "string" && name) {
                return name;
              }
              if (typeof id === "string" && id) {
                return id;
              }
            }
            return `Поле ${index + 1}`;
          })
        : ["Поле 1", "Поле 2", "Поле 3"];

    const dataRows = (rows.length > 0 ? rows : [{ id: "empty-row", cells: {} }]).map((row, rowIndex) => {
      const rowData = row && typeof row === "object" ? (row as { id?: unknown; cells?: unknown; fields?: unknown }) : {};
      const rowId = typeof rowData.id === "string" ? rowData.id : `row-${rowIndex}`;
      const cellsSource =
        rowData.cells && typeof rowData.cells === "object"
          ? (rowData.cells as Record<string, unknown>)
          : rowData.fields && typeof rowData.fields === "object"
            ? (rowData.fields as Record<string, unknown>)
            : {};

      return {
        id: rowId,
        cells: visibleColumns.map((columnName) => String(cellsSource[columnName] ?? "—")),
      };
    });

    return [
      "div",
      mergeAttributes(
        {
          "data-table-embed": "true",
          "data-embed-id": embedId,
          "data-table-id": tableId,
          "data-view-id": viewId,
          "data-status": status,
          class: "my-6 overflow-hidden rounded-[24px] border border-line bg-white shadow-sm",
        },
        {
          contenteditable: "false",
        },
      ),
      [
        "div",
        {
          class: "border-b border-line bg-slate-50 px-4 py-3",
        },
        ["div", { class: "inline-flex rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white" }, badge],
        ["div", { class: "mt-2 text-base font-semibold text-ink" }, title],
        ["div", { class: "mt-1 text-xs text-slate-400" }, `${viewName}. ${updatedAt}`],
      ],
      [
        "div",
        {
          class: "px-4 py-4 text-sm text-slate-600",
        },
        [
          "div",
          { class: "overflow-x-auto" },
          [
            "table",
            { class: "w-full min-w-[520px] border-collapse" },
            [
              "thead",
              {},
              [
                "tr",
                { class: "bg-slate-50 text-xs font-semibold uppercase tracking-[0.08em] text-slate-500" },
                ...visibleColumns.map((columnName) => ["th", { class: "border border-line px-3 py-2 text-left" }, columnName]),
              ],
            ],
            [
              "tbody",
              {},
              ...dataRows.map((row) => [
                "tr",
                { "data-row-id": row.id, class: "text-sm text-slate-700" },
                ...row.cells.map((cell) => ["td", { class: "border border-line px-3 py-2" }, cell]),
              ]),
            ],
          ],
        ],
      ],
    ];
  },
});
