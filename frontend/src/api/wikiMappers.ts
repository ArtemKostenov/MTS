import { parseWikiContent } from "@/api/wikiContent";
import type {
  BacklinkDto,
  PageDraftDto,
  PageGraphDto,
  CommentDto,
  PageSearchResultDto,
  RevisionDto,
  TableColumnDto,
  TableMetadataDto,
  TableRowsResponseDto,
  TableRowDto,
  TableViewDto,
  WikiPageDto,
} from "@/api/wikiContracts";
import type {
  Backlink,
  PageGraph,
  CommentReply,
  CommentThread,
  EmbeddedTable,
  PageSummary,
  EditorDraft,
  Revision,
  TableColumn,
  TableOption,
  TableRow,
  TableViewOption,
  WikiPage,
} from "@/types/wiki";

function formatInstant(value?: string | null): string {
  if (!value) {
    return "Без даты";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

function createEmptyTable(title = "Таблица еще не выбрана"): EmbeddedTable {
  return {
    embedId: "table-placeholder-embed",
    id: "table-placeholder",
    title,
    badge: "MWS Tables",
    status: "empty",
    viewId: null,
    viewName: null,
    columns: [],
    rows: [],
    updatedAt: null,
  };
}

function mapCommentReply(dto: CommentDto): CommentReply {
  return {
    id: dto.id,
    author: dto.createdBy || "Неизвестный автор",
    body: dto.content || "Ответ без текста",
    time: formatInstant(dto.createdAt),
    parentId: dto.parentId ?? null,
  };
}

function mapCommentThread(dto: CommentDto, replies: CommentReply[]): CommentThread {
  return {
    id: dto.id,
    pageId: dto.pageId,
    blockId: dto.blockId ?? null,
    selection: dto.selection ?? null,
    author: dto.createdBy || "Неизвестный автор",
    body: dto.content || "Комментарий без текста",
    time: formatInstant(dto.createdAt),
    status: dto.status === "resolved" ? "resolved" : "open",
    resolved: dto.status === "resolved" || Boolean(dto.resolvedAt),
    replies,
  };
}

export function mapWikiPageDto(dto: WikiPageDto): WikiPage {
  const parsedContent = parseWikiContent(dto.contentJson);

  return {
    id: dto.id,
    spaceId: dto.spaceId,
    title: dto.title,
    slug: dto.slug,
    description: parsedContent.description,
    contentJson: dto.contentJson,
    contentVersion: dto.contentVersion ?? 0,
    backendStatus: dto.status,
    body: parsedContent.body,
    quote: parsedContent.quote,
    saveStatus: "saved",
    collaborators: [],
    comments: [],
    backlinks: [],
    graph: { nodes: [], edges: [] },
    revisions: [],
    table: parsedContent.table ?? createEmptyTable(),
    images: parsedContent.images,
    createdBy: dto.createdBy,
    updatedBy: dto.updatedBy,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export function mapBacklinkDto(dto: BacklinkDto): Backlink {
  return {
    id: dto.sourcePageId,
    title: dto.sourcePageTitle,
    snippet: dto.anchorText || "Ссылка из другой страницы knowledge-графа.",
    time: "Связанный документ",
  };
}

export function mapPageGraphDto(dto: PageGraphDto): PageGraph {
  return {
    nodes: (dto.nodes ?? []).map((node) => ({
      id: node.id,
      title: node.title,
      slug: node.slug,
      current: Boolean(node.current),
    })),
    edges: (dto.edges ?? []).map((edge) => ({
      sourceId: edge.sourceId,
      targetId: edge.targetId,
      anchorText: edge.anchorText,
    })),
  };
}

export function mapCommentDtos(dtos: CommentDto[]): CommentThread[] {
  const repliesByParent = new Map<string, CommentReply[]>();

  for (const dto of dtos) {
    if (!dto.parentId) {
      continue;
    }

    const currentReplies = repliesByParent.get(dto.parentId) ?? [];
    currentReplies.push(mapCommentReply(dto));
    repliesByParent.set(dto.parentId, currentReplies);
  }

  return dtos
    .filter((dto) => !dto.parentId)
    .map((dto) => mapCommentThread(dto, repliesByParent.get(dto.id) ?? []));
}

export function mapRevisionDto(dto: RevisionDto): Revision {
  return {
    id: dto.id,
    version: dto.version,
    label: `Версия ${dto.version}`,
    author: dto.authorId || "system",
    time: formatInstant(dto.createdAt),
    snapshotJson: dto.snapshotJson,
    current: false,
  };
}

export function mapPageSummaryDto(dto: PageSearchResultDto | WikiPageDto): PageSummary {
  return {
    id: dto.id,
    title: dto.title,
    slug: dto.slug,
    updatedAt: "updatedAt" in dto ? dto.updatedAt ?? null : null,
  };
}

export function mapTableOptionDto(dto: TableMetadataDto): TableOption {
  return {
    id: dto.id,
    title: dto.name,
    updatedAt: "Данные из MWS Tables",
    rows: 0,
  };
}

export function mapTableViewDto(dto: TableViewDto): TableViewOption {
  return {
    id: dto.id,
    name: dto.name,
  };
}

export function mapTableColumnDto(dto: TableColumnDto): TableColumn {
  const raw = dto as unknown as { id?: unknown; name?: unknown; type?: unknown; title?: unknown; fieldName?: unknown };
  const idValue = typeof raw.id === "string" && raw.id ? raw.id : "";
  const nameValue =
    typeof raw.name === "string" && raw.name
      ? raw.name
      : typeof raw.title === "string" && raw.title
        ? raw.title
        : typeof raw.fieldName === "string" && raw.fieldName
          ? raw.fieldName
          : idValue || "Поле";

  return {
    id: idValue || `column-${nameValue}`,
    name: nameValue,
    type: typeof raw.type === "string" && raw.type ? raw.type : "text",
  };
}

export function mapTableRowDto(dto: TableRowDto): TableRow {
  const rawCells = dto.cells ?? dto.fields ?? {};
  return {
    id: dto.id ?? dto.recordId ?? `row-${Math.random().toString(36).slice(2, 8)}`,
    cells: Object.fromEntries(Object.entries(rawCells).map(([key, value]) => [key, String(value ?? "")])),
  };
}

export function mapTablePreviewDto(dto: TableRowsResponseDto, fallbackTitle: string): EmbeddedTable {
  const rawDto = dto as unknown as {
    rows?: unknown;
    records?: unknown;
    columns?: unknown;
    fields?: unknown;
    tableId?: string;
    dstId?: string;
    viewId?: string | null;
    viewName?: string | null;
    updatedAt?: string | null;
    accessDenied?: boolean | null;
    deleted?: boolean | null;
    empty?: boolean | null;
  };

  const rawRows = Array.isArray(rawDto.rows) ? rawDto.rows : Array.isArray(rawDto.records) ? rawDto.records : [];
  const rows = rawRows.map((row) => mapTableRowDto(row as TableRowDto));

  const rawColumns = Array.isArray(rawDto.columns) ? rawDto.columns : Array.isArray(rawDto.fields) ? rawDto.fields : [];
  let columns = rawColumns.map((column) => mapTableColumnDto(column as TableColumnDto));

  if (columns.length === 0) {
    const firstFilledRow = rows.find((row) => Object.keys(row.cells).length > 0);
    if (firstFilledRow) {
      columns = Object.keys(firstFilledRow.cells).map((key, index) => ({
        id: `derived-${index}-${key}`,
        name: key,
        type: "text",
      }));
    }
  }

  return {
    id: rawDto.tableId || rawDto.dstId || "",
    title: fallbackTitle,
    badge: "MWS Tables",
    status: rawDto.deleted ? "deleted" : rawDto.accessDenied ? "no-access" : rawDto.empty || rows.length === 0 ? "empty" : "synced",
    viewId: rawDto.viewId ?? null,
    viewName: rawDto.viewName ?? null,
    columns,
    rows,
    updatedAt: rawDto.updatedAt ?? null,
  };
}

export function mapPageDraftDto(dto: PageDraftDto): EditorDraft {
  return {
    id: dto.id,
    label: dto.label || "Черновик",
    titleSnapshot: dto.titleSnapshot || "Без названия",
    contentJson: dto.contentJson || "",
    savedAt: formatInstant(dto.createdAt),
  };
}
