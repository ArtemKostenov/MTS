export interface BacklinkDto {
  sourcePageId: string;
  sourcePageTitle: string;
  anchorText: string;
}

export interface PageGraphNodeDto {
  id: string;
  title: string;
  slug: string;
  current: boolean;
}

export interface PageGraphEdgeDto {
  sourceId: string;
  targetId: string;
  anchorText?: string;
}

export interface PageGraphDto {
  nodes: PageGraphNodeDto[];
  edges: PageGraphEdgeDto[];
}

export interface CommentDto {
  id: string;
  pageId: string;
  blockId?: string | null;
  selection?: string | null;
  content: string;
  status: string;
  createdBy: string;
  createdAt: string;
  resolvedAt?: string | null;
  parentId?: string | null;
}

export interface CreateCommentRequestDto {
  blockId?: string;
  selection?: string;
  content: string;
}

export interface CreateReplyRequestDto {
  content: string;
}

export interface UpdateCommentRequestDto {
  status: "open" | "resolved";
}

export interface RevisionDto {
  id: string;
  version: number;
  snapshotJson: string;
  authorId?: string | null;
  createdAt?: string | null;
}

export interface PageSearchResultDto {
  id: string;
  title: string;
  slug: string;
  updatedAt?: string | null;
}

export interface WikiPageDto {
  id: string;
  spaceId: string;
  title: string;
  slug: string;
  contentJson: string;
  contentVersion: number;
  status: string;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface CreatePageRequestDto {
  spaceId: string;
  title: string;
  contentJson: string;
}

export interface UpdatePageRequestDto {
  title?: string;
  contentJson?: string;
  contentText?: string;
  baseContentVersion?: number;
}

export interface TableMetadataDto {
  id: string;
  name: string;
}

export interface TableViewDto {
  id: string;
  name: string;
}

export interface TableColumnDto {
  id: string;
  name: string;
  type: string;
}

export interface TableRowDto {
  id?: string;
  cells?: Record<string, unknown>;
  recordId?: string;
  fields?: Record<string, unknown>;
}

export interface TableRowsResponseDto {
  tableId: string;
  viewId?: string | null;
  viewName?: string | null;
  columns?: TableColumnDto[] | null;
  rows?: TableRowDto[] | null;
  updatedAt?: string | null;
  accessDenied?: boolean | null;
  deleted?: boolean | null;
  empty?: boolean | null;
}

export type TableSearchResponseDto =
  | {
      tables: TableMetadataDto[];
      total?: number;
    }
  | TableMetadataDto[];

export interface AiAssistRequestDto {
  prompt: string;
  context: string;
}

export interface PageDraftDto {
  id: string;
  pageId: string;
  label: string;
  titleSnapshot: string;
  contentJson: string;
  createdBy?: string | null;
  createdAt?: string | null;
}

export interface CreatePageDraftRequestDto {
  label: string;
  titleSnapshot: string;
  contentJson: string;
}
