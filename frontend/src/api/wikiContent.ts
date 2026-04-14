import type { EmbeddedTable, PageImage } from "@/types/wiki";

export interface RichTextNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: RichTextNode[];
}

interface RichTextDocument extends RichTextNode {
  type: "doc";
  content: RichTextNode[];
}

interface ParsedWikiContent {
  body: string[];
  quote: string;
  description: string;
  table: EmbeddedTable | null;
  images: PageImage[];
}

interface TableEmbedNodeAttrs {
  embedId?: string;
  id?: string;
  title?: string;
  badge?: string;
  status?: EmbeddedTable["status"];
  viewId?: string | null;
  viewName?: string | null;
  columns?: Array<{ id?: string; name?: string; type?: string }>;
  rows?: Array<{ id?: string; cells?: Record<string, unknown> }>;
  updatedAt?: string | null;
}

const fallbackQuote = "Здесь появится ключевая мысль или важный callout после загрузки данных.";
const fallbackDescription = "Подключите backend API, чтобы получить текст, связи и живые таблицы страницы.";

function createEmptyDocument(): RichTextDocument {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [],
      },
    ],
  };
}

function parseDocument(contentJson: string): RichTextDocument {
  if (!contentJson) {
    return createEmptyDocument();
  }

  try {
    const parsed = JSON.parse(contentJson) as RichTextNode;
    if (parsed.type === "doc" && Array.isArray(parsed.content)) {
      return {
        type: "doc",
        content: parsed.content,
      };
    }
  } catch {
    return createEmptyDocument();
  }

  return createEmptyDocument();
}

function extractNodeText(node: RichTextNode | undefined): string {
  if (!node) {
    return "";
  }

  if (node.type === "hardBreak") {
    return "\n";
  }

  if (typeof node.text === "string") {
    return node.text;
  }

  if (!Array.isArray(node.content)) {
    return "";
  }

  return node.content
    .map(extractNodeText)
    .join("")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n");
}

function parseTableEmbed(attrs: TableEmbedNodeAttrs | undefined): EmbeddedTable | null {
  if (!attrs || typeof attrs.id !== "string" || typeof attrs.title !== "string") {
    return null;
  }

  const status = attrs.status;
  const normalizedStatus: EmbeddedTable["status"] =
    status === "synced" || status === "stale" || status === "loading" || status === "deleted" || status === "no-access" || status === "empty"
      ? status
      : "synced";

  return {
    embedId: typeof attrs.embedId === "string" ? attrs.embedId : `table-embed-${attrs.id}`,
    id: attrs.id,
    title: attrs.title,
    badge: typeof attrs.badge === "string" ? attrs.badge : "MWS Tables",
    status: normalizedStatus,
    viewId: typeof attrs.viewId === "string" ? attrs.viewId : null,
    viewName: typeof attrs.viewName === "string" ? attrs.viewName : null,
    columns: Array.isArray(attrs.columns)
      ? attrs.columns.map((column, index) => ({
          id: typeof column?.id === "string" ? column.id : `column-${index}`,
          name: typeof column?.name === "string" ? column.name : `Поле ${index + 1}`,
          type: typeof column?.type === "string" ? column.type : "text",
        }))
      : [],
    rows: Array.isArray(attrs.rows)
      ? attrs.rows.map((row, index) => ({
          id: typeof row?.id === "string" ? row.id : `row-${index}`,
          cells: Object.fromEntries(Object.entries(row?.cells ?? {}).map(([key, value]) => [key, String(value ?? "")])),
        }))
      : [],
    updatedAt: typeof attrs.updatedAt === "string" ? attrs.updatedAt : null,
  };
}

function parseImageNode(node: RichTextNode | undefined): PageImage | null {
  const attrs = node?.attrs;
  if (!attrs || typeof attrs.src !== "string") {
    return null;
  }

  return {
    id: typeof attrs.id === "string" ? attrs.id : `image-${Math.random().toString(36).slice(2, 8)}`,
    src: attrs.src,
    alt: typeof attrs.alt === "string" ? attrs.alt : null,
    caption: typeof attrs.caption === "string" ? attrs.caption : null,
  };
}

export function parseWikiContent(contentJson: string): ParsedWikiContent {
  if (!contentJson) {
    return {
      body: [],
      quote: fallbackQuote,
      description: fallbackDescription,
      table: null,
      images: [],
    };
  }

  try {
    const document = parseDocument(contentJson);
    const body: string[] = [];
    let quote = "";
    let table: EmbeddedTable | null = null;
    const images: PageImage[] = [];

    for (const node of document.content ?? []) {
      if (node.type === "tableEmbed" && !table) {
        table = parseTableEmbed(node.attrs);
        continue;
      }

      if (node.type === "image") {
        const image = parseImageNode(node);
        if (image) {
          images.push(image);
        }
        continue;
      }

      const text = extractNodeText(node);
      if (!text) {
        continue;
      }

      if (node.type === "blockquote" && !quote) {
        quote = text;
        continue;
      }

      if (node.type === "paragraph" || node.type === "heading" || node.type === "bulletList" || node.type === "orderedList" || node.type === "taskList") {
        body.push(text);
      }
    }

    return {
      body,
      quote: quote || fallbackQuote,
      description: body[0] ? body[0].slice(0, 180) : "Страница загружена, но в contentJson пока нет текстовых блоков для предпросмотра.",
      table,
      images,
    };
  } catch {
    return {
      body: [],
      quote: "Не удалось распарсить contentJson страницы.",
      description: "Получен ответ от backend API, но содержимое документа нужно адаптировать под формат редактора.",
      table: null,
      images: [],
    };
  }
}

export function getEmbeddedTables(contentJson: string): EmbeddedTable[] {
  const document = parseDocument(contentJson);
  const tables: EmbeddedTable[] = [];

  for (const node of document.content ?? []) {
    if (node.type !== "tableEmbed") {
      continue;
    }

    const table = parseTableEmbed((node.attrs ?? {}) as TableEmbedNodeAttrs);
    if (table) {
      tables.push(table);
    }
  }

  return tables;
}

export function createTableEmbedNode(table: EmbeddedTable): RichTextNode {
  return {
    type: "tableEmbed",
    attrs: {
      embedId: table.embedId,
      id: table.id,
      title: table.title,
      badge: table.badge,
      status: table.status,
      viewId: table.viewId ?? undefined,
      viewName: table.viewName ?? undefined,
      columns: table.columns,
      rows: table.rows,
      updatedAt: table.updatedAt ?? undefined,
    },
  };
}

export function updateTableEmbedInContentJson(contentJson: string, embedId: string, nextTable: EmbeddedTable): string {
  const document = parseDocument(contentJson);
  const nextContent = (document.content ?? []).map((node) => {
    const nodeEmbedId = typeof node.attrs?.embedId === "string" ? node.attrs.embedId : undefined;
    const nodeTableId = typeof node.attrs?.id === "string" ? node.attrs.id : undefined;
    const matchesEmbed = nodeEmbedId === embedId;
    const matchesTableFallback = !nodeEmbedId && nodeTableId === nextTable.id;
    if (node.type !== "tableEmbed" || (!matchesEmbed && !matchesTableFallback)) {
      return node;
    }

    return createTableEmbedNode(nextTable);
  });

  return JSON.stringify({
    type: "doc",
    content: nextContent.length > 0 ? nextContent : createEmptyDocument().content,
  });
}

export function updateTableCellInContentJson(contentJson: string, embedId: string, recordId: string, columnName: string, value: string): string {
  const document = parseDocument(contentJson);
  const nextContent = (document.content ?? []).map((node) => {
    if (node.type !== "tableEmbed") {
      return node;
    }

    const nodeEmbedId = typeof node.attrs?.embedId === "string" ? node.attrs.embedId : undefined;
    if (nodeEmbedId !== embedId) {
      return node;
    }

    const attrs = (node.attrs ?? {}) as TableEmbedNodeAttrs;
    const currentRows = Array.isArray(attrs.rows) ? attrs.rows : [];
    const nextRows = currentRows.map((row) => {
      const rowId = typeof row?.id === "string" ? row.id : "";
      if (rowId !== recordId) {
        return row;
      }
      const rowCells = row?.cells && typeof row.cells === "object" ? row.cells : {};
      return {
        ...row,
        cells: {
          ...rowCells,
          [columnName]: value,
        },
      };
    });

    return {
      ...node,
      attrs: {
        ...attrs,
        rows: nextRows,
      },
    };
  });

  return JSON.stringify({
    type: "doc",
    content: nextContent.length > 0 ? nextContent : createEmptyDocument().content,
  });
}

export function extractTextEditorContentJson(contentJson: string): string {
  const document = parseDocument(contentJson);
  const content = document.content.filter((node) => node.type !== "tableEmbed" && node.type !== "image");

  return JSON.stringify({
    type: "doc",
    content: content.length > 0 ? content : [{ type: "paragraph", content: [] }],
  });
}

export function serializeEditorDocumentToContentJson(
  editorContentJson: string,
  table?: EmbeddedTable | null,
  images: PageImage[] = [],
): string {
  const document = parseDocument(editorContentJson);
  const content = [...document.content.filter((node) => node.type !== "tableEmbed" && node.type !== "image")];

  if (table && table.id !== "table-placeholder") {
    content.push({
      type: "tableEmbed",
      attrs: {
        id: table.id,
        title: table.title,
        badge: table.badge,
        status: table.status,
        viewId: table.viewId ?? undefined,
        viewName: table.viewName ?? undefined,
      },
    });
  }

  for (const image of images) {
    content.push({
      type: "image",
      attrs: {
        id: image.id,
        src: image.src,
        alt: image.alt ?? undefined,
        caption: image.caption ?? undefined,
      },
    });
  }

  return JSON.stringify({
    type: "doc",
    content,
  });
}

export function serializeEditorTextToContentJson(text: string, table?: EmbeddedTable | null, images: PageImage[] = []): string {
  const normalizedText = text.replace(/\r\n/g, "\n");
  const lines = normalizedText.split("\n");
  const paragraphContent: RichTextNode[] = [];

  lines.forEach((line, index) => {
    paragraphContent.push({
      type: "text",
      text: line,
    });

    if (index < lines.length - 1) {
      paragraphContent.push({
        type: "hardBreak",
      });
    }
  });

  return serializeEditorDocumentToContentJson(
    JSON.stringify({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: paragraphContent,
        },
      ],
    }),
    table,
    images,
  );
}
