import { ApiError, HttpClient } from "@/api/httpClient";
import type {
  AiAssistRequestDto,
  BacklinkDto,
  PageGraphDto,
  PageDraftDto,
  CommentDto,
  CreateCommentRequestDto,
  CreatePageDraftRequestDto,
  CreatePageRequestDto,
  CreateReplyRequestDto,
  PageSearchResultDto,
  RevisionDto,
  TableMetadataDto,
  TableRowsResponseDto,
  TableSearchResponseDto,
  TableViewDto,
  UpdateCommentRequestDto,
  UpdatePageRequestDto,
  WikiPageDto,
} from "@/api/wikiContracts";
import {
  mapBacklinkDto,
  mapCommentDtos,
  mapPageDraftDto,
  mapPageSummaryDto,
  mapPageGraphDto,
  mapRevisionDto,
  mapTableOptionDto,
  mapTablePreviewDto,
  mapTableViewDto,
  mapWikiPageDto,
} from "@/api/wikiMappers";
import type { Backlink, CommentThread, EditorDraft, EmbeddedTable, PageGraph, PageSummary, Revision, TableOption, TableViewOption, WikiPage } from "@/types/wiki";

export interface WikiRepository {
  getPage(pageId: string, signal?: AbortSignal): Promise<WikiPage>;
  getPages(spaceId: string, signal?: AbortSignal): Promise<PageSummary[]>;
  searchPages(query: string, spaceId: string, signal?: AbortSignal): Promise<PageSummary[]>;
  getBacklinks(pageId: string, signal?: AbortSignal): Promise<Backlink[]>;
  getPageGraph(pageId: string, signal?: AbortSignal): Promise<PageGraph>;
  getComments(pageId: string, signal?: AbortSignal): Promise<CommentThread[]>;
  getCommentHistory(pageId: string, signal?: AbortSignal): Promise<CommentThread[]>;
  getDrafts(pageId: string, signal?: AbortSignal): Promise<EditorDraft[]>;
  createDraft(pageId: string, payload: CreatePageDraftRequestDto, signal?: AbortSignal): Promise<EditorDraft>;
  deleteDraft(pageId: string, draftId: string, signal?: AbortSignal): Promise<void>;
  createComment(pageId: string, payload: CreateCommentRequestDto, signal?: AbortSignal): Promise<CommentThread>;
  createReply(threadId: string, payload: CreateReplyRequestDto, signal?: AbortSignal): Promise<CommentThread>;
  updateCommentStatus(threadId: string, payload: UpdateCommentRequestDto, signal?: AbortSignal): Promise<CommentThread>;
  getRevisions(pageId: string, signal?: AbortSignal): Promise<Revision[]>;
  getRevision(pageId: string, revisionId: string, signal?: AbortSignal): Promise<WikiPage>;
  restoreRevision(pageId: string, revisionId: string, signal?: AbortSignal): Promise<WikiPage>;
  getTables(query?: string, signal?: AbortSignal): Promise<TableOption[]>;
  getTable(tableId: string, signal?: AbortSignal): Promise<TableOption>;
  getTableViews(tableId: string, signal?: AbortSignal): Promise<TableViewOption[]>;
  getTablePreview(tableId: string, title: string, viewId?: string, signal?: AbortSignal): Promise<EmbeddedTable>;
  updateTableCell(tableId: string, recordId: string, columnName: string, value: string, signal?: AbortSignal): Promise<void>;
  createPage(payload: CreatePageRequestDto, signal?: AbortSignal): Promise<WikiPage>;
  updatePage(pageId: string, payload: UpdatePageRequestDto, signal?: AbortSignal): Promise<WikiPage>;
  deletePage(pageId: string, signal?: AbortSignal): Promise<void>;
  assist(payload: AiAssistRequestDto, signal?: AbortSignal): Promise<string>;
}

class HttpWikiRepository implements WikiRepository {
  constructor(
    private readonly client: HttpClient,
    private readonly options: {
      userId: string;
      tablesSpaceId: string;
      tablesToken?: string;
    },
  ) {}

  async getPage(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<WikiPageDto>(`/wiki/pages/${pageId}`, signal);
    return mapWikiPageDto(response);
  }

  async getPages(spaceId: string, signal?: AbortSignal) {
    const response = await this.client.get<WikiPageDto[]>(`/wiki/pages?spaceId=${encodeURIComponent(spaceId)}`, signal);
    return response.map(mapPageSummaryDto);
  }

  async searchPages(query: string, spaceId: string, signal?: AbortSignal) {
    const response = await this.client.get<PageSearchResultDto[]>(
      `/wiki/pages/search?q=${encodeURIComponent(query)}&spaceId=${encodeURIComponent(spaceId)}`,
      signal,
    );
    return response.map(mapPageSummaryDto);
  }

  async getBacklinks(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<BacklinkDto[]>(`/wiki/pages/${pageId}/backlinks`, signal);
    return response.map(mapBacklinkDto);
  }

  async getPageGraph(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<PageGraphDto>(`/wiki/pages/${pageId}/graph`, signal);
    return mapPageGraphDto(response);
  }

  async getComments(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<CommentDto[]>(`/wiki/pages/${pageId}/comments`, signal);
    return mapCommentDtos(response);
  }

  async getCommentHistory(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<CommentDto[]>(`/wiki/pages/${pageId}/comment-history`, signal);
    return mapCommentDtos(response);
  }

  async getDrafts(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<PageDraftDto[]>(`/wiki/pages/${pageId}/drafts`, signal);
    return response.map(mapPageDraftDto);
  }

  async createDraft(pageId: string, payload: CreatePageDraftRequestDto, signal?: AbortSignal) {
    const response = await this.client.post<PageDraftDto>(`/wiki/pages/${pageId}/drafts`, payload, signal, {
      "X-User-Id": this.options.userId,
    });
    return mapPageDraftDto(response);
  }

  async deleteDraft(pageId: string, draftId: string, signal?: AbortSignal) {
    await this.client.delete<void>(`/wiki/pages/${pageId}/drafts/${draftId}`, signal);
  }

  async createComment(pageId: string, payload: CreateCommentRequestDto, signal?: AbortSignal) {
    const response = await this.client.post<CommentDto>(`/wiki/pages/${pageId}/comments`, payload, signal, {
      "X-User-Id": this.options.userId,
    });
    return mapCommentDtos([response])[0];
  }

  async createReply(threadId: string, payload: CreateReplyRequestDto, signal?: AbortSignal) {
    const response = await this.client.post<CommentDto>(`/wiki/comments/${threadId}/replies`, payload, signal, {
      "X-User-Id": this.options.userId,
    });
    return mapCommentDtos([response])[0];
  }

  async updateCommentStatus(threadId: string, payload: UpdateCommentRequestDto, signal?: AbortSignal) {
    const response = await this.client.patch<CommentDto>(`/wiki/comments/${threadId}`, payload, signal);
    return mapCommentDtos([response])[0];
  }

  async getRevisions(pageId: string, signal?: AbortSignal) {
    const response = await this.client.get<RevisionDto[]>(`/wiki/pages/${pageId}/revisions`, signal);
    return response.map(mapRevisionDto);
  }

  async getRevision(pageId: string, revisionId: string, signal?: AbortSignal) {
    const response = await this.client.get<WikiPageDto>(`/wiki/pages/${pageId}/revisions/${revisionId}`, signal);
    return mapWikiPageDto(response);
  }

  async restoreRevision(pageId: string, revisionId: string, signal?: AbortSignal) {
    const response = await this.client.post<WikiPageDto>(`/wiki/pages/${pageId}/revisions/${revisionId}/restore`, undefined, signal, {
      "X-User-Id": this.options.userId,
    });
    return mapWikiPageDto(response);
  }

  async getTables(query = "", signal?: AbortSignal) {
    if (!this.options.tablesToken || !this.options.tablesSpaceId) {
      return [];
    }

    const response = await this.client.get<TableSearchResponseDto>(
      `/tables/search?spaceId=${encodeURIComponent(this.options.tablesSpaceId)}&q=${encodeURIComponent(query)}`,
      signal,
      {
        Authorization: `Bearer ${this.options.tablesToken}`,
      },
    );

    const items = Array.isArray(response) ? response : response.tables ?? [];
    return items.map(mapTableOptionDto);
  }

  async getTable(tableId: string, signal?: AbortSignal) {
    if (!this.options.tablesToken) {
      throw new ApiError("Для загрузки таблиц нужен VITE_TABLES_AUTH_TOKEN.", 400);
    }

    const response = await this.client.get<TableMetadataDto>(`/tables/${tableId}`, signal, {
      Authorization: `Bearer ${this.options.tablesToken}`,
    });

    return mapTableOptionDto(response);
  }

  async getTableViews(tableId: string, signal?: AbortSignal) {
    if (!this.options.tablesToken) {
      throw new ApiError("Для загрузки представлений нужен VITE_TABLES_AUTH_TOKEN.", 400);
    }

    const response = await this.client.get<TableViewDto[]>(`/tables/${tableId}/views`, signal, {
      Authorization: `Bearer ${this.options.tablesToken}`,
    });

    return response.map(mapTableViewDto);
  }

  async getTablePreview(tableId: string, title: string, viewId = "", signal?: AbortSignal) {
    if (!this.options.tablesToken) {
      throw new ApiError("Для загрузки preview таблицы нужен VITE_TABLES_AUTH_TOKEN.", 400);
    }

    const search = viewId ? `?viewId=${encodeURIComponent(viewId)}` : "";
    const response = await this.client.get<TableRowsResponseDto>(`/tables/${tableId}/embed${search}`, signal, {
      Authorization: `Bearer ${this.options.tablesToken}`,
    });
    const rawResponse = response as TableRowsResponseDto & {
      rows?: Array<{ id?: string; cells?: Record<string, unknown>; recordId?: string; fields?: Record<string, unknown> }> | null;
      records?: Array<{ id?: string; cells?: Record<string, unknown>; recordId?: string; fields?: Record<string, unknown> }> | null;
      columns?: Array<{ id?: string; name?: string; type?: string; title?: string; fieldName?: string }> | null;
      fields?: Array<{ id?: string; name?: string; type?: string; title?: string; fieldName?: string }> | null;
      dstId?: string;
    };

    const rawRows = Array.isArray(rawResponse.rows) ? rawResponse.rows : Array.isArray(rawResponse.records) ? rawResponse.records : [];
    const rows = rawRows.map((row, index) => ({
      id: row.id || row.recordId || `row-${index}`,
      cells: Object.fromEntries(Object.entries(row.cells ?? row.fields ?? {}).map(([key, value]) => [key, String(value ?? "")])),
    }));

    const rawColumns = Array.isArray(rawResponse.columns) ? rawResponse.columns : Array.isArray(rawResponse.fields) ? rawResponse.fields : [];
    const columns =
      rawColumns.length > 0
        ? rawColumns.map((column, index) => ({
            id: column.id || `column-${index}`,
            name: column.name || column.title || column.fieldName || column.id || `Поле ${index + 1}`,
            type: column.type || "text",
          }))
        : Object.keys(rows.find((row) => Object.keys(row.cells).length > 0)?.cells ?? {}).map((key, index) => ({
            id: `derived-${index}-${key}`,
            name: key,
            type: "text",
          }));

    return {
      id: rawResponse.tableId || rawResponse.dstId || tableId,
      title,
      badge: "MWS Tables",
      status: rawResponse.deleted ? "deleted" : rawResponse.accessDenied ? "no-access" : rawResponse.empty || rows.length === 0 ? "empty" : "synced",
      viewId: rawResponse.viewId ?? null,
      viewName: rawResponse.viewName ?? null,
      columns,
      rows,
      updatedAt: rawResponse.updatedAt ?? null,
    };
  }

  async updateTableCell(tableId: string, recordId: string, columnName: string, value: string, signal?: AbortSignal) {
    if (!this.options.tablesToken) {
      throw new ApiError("Для обновления таблицы нужен VITE_TABLES_AUTH_TOKEN.", 400);
    }

    await this.client.patch<void>(
      `/tables/${tableId}/records/${recordId}`,
      {
        fields: {
          [columnName]: value,
        },
      },
      signal,
      {
        Authorization: `Bearer ${this.options.tablesToken}`,
      },
    );
  }

  async createPage(payload: CreatePageRequestDto, signal?: AbortSignal) {
    const response = await this.client.post<WikiPageDto>("/wiki/pages", payload, signal, {
      "X-User-Id": this.options.userId,
    });
    return mapWikiPageDto(response);
  }

  async updatePage(pageId: string, payload: UpdatePageRequestDto, signal?: AbortSignal) {
    const response = await this.client.patch<WikiPageDto>(`/wiki/pages/${pageId}`, payload, signal, {
      "X-User-Id": this.options.userId,
    });
    return mapWikiPageDto(response);
  }

  async deletePage(pageId: string, signal?: AbortSignal) {
    await this.client.delete<void>(`/wiki/pages/${pageId}`, signal);
  }

  async assist(payload: AiAssistRequestDto, signal?: AbortSignal) {
    return this.client.post<string>("/ai/assist", payload, signal);
  }
}

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || "http://localhost:8080/api";
const userId = (import.meta.env.VITE_WIKI_USER_ID as string | undefined)?.trim() || "demo-user";
const tablesSpaceId = (import.meta.env.VITE_TABLES_SPACE_ID as string | undefined)?.trim() || "";
const tablesToken = (import.meta.env.VITE_TABLES_AUTH_TOKEN as string | undefined)?.trim() || "";

export const wikiRepository: WikiRepository = new HttpWikiRepository(
  new HttpClient({
    baseUrl: apiBaseUrl,
    defaultHeaders: {
      Accept: "application/json",
    },
  }),
  {
    userId,
    tablesSpaceId,
    tablesToken,
  },
);
