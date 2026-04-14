export type SaveStatus = "saved" | "saving" | "offline" | "error";
export type SidebarTab = "comments" | "backlinks" | "history";

export interface Collaborator {
  id: string;
  name: string;
  color: string;
  initials: string;
}

export interface CommentReply {
  id: string;
  author: string;
  body: string;
  time: string;
  parentId?: string | null;
}

export interface CommentThread {
  id: string;
  pageId?: string;
  blockId?: string | null;
  selection?: string | null;
  author: string;
  body: string;
  time: string;
  status?: "open" | "resolved";
  resolved?: boolean;
  replies?: CommentReply[];
}

export interface Backlink {
  id: string;
  title: string;
  snippet: string;
  time: string;
  deleted?: boolean;
}

export interface Revision {
  id: string;
  version: number;
  label: string;
  author: string;
  time: string;
  snapshotJson: string;
  current?: boolean;
}

export interface EditorDraft {
  id: string;
  label: string;
  contentJson: string;
  titleSnapshot: string;
  savedAt: string;
}

export interface PageSummary {
  id: string;
  title: string;
  slug: string;
  updatedAt?: string | null;
}

export interface PageGraphNode {
  id: string;
  title: string;
  slug: string;
  current: boolean;
}

export interface PageGraphEdge {
  sourceId: string;
  targetId: string;
  anchorText?: string;
}

export interface PageGraph {
  nodes: PageGraphNode[];
  edges: PageGraphEdge[];
}

export interface TableViewOption {
  id: string;
  name: string;
}

export interface TableColumn {
  id: string;
  name: string;
  type: string;
}

export interface TableRow {
  id: string;
  cells: Record<string, string>;
}

export interface EmbeddedTable {
  embedId?: string;
  id: string;
  title: string;
  badge: string;
  status: "synced" | "stale" | "loading" | "deleted" | "no-access" | "empty";
  viewId?: string | null;
  viewName?: string | null;
  columns: TableColumn[];
  rows: TableRow[];
  updatedAt?: string | null;
}

export interface PageImage {
  id: string;
  src: string;
  alt?: string | null;
  caption?: string | null;
}

export interface WikiPage {
  id: string;
  spaceId: string;
  title: string;
  slug: string;
  description: string;
  contentJson: string;
  contentVersion: number;
  backendStatus: string;
  body: string[];
  quote: string;
  saveStatus: SaveStatus;
  collaborators: Collaborator[];
  comments: CommentThread[];
  backlinks: Backlink[];
  graph: PageGraph;
  revisions: Revision[];
  table: EmbeddedTable;
  images: PageImage[];
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface TableOption {
  id: string;
  title: string;
  updatedAt: string;
  rows: number;
}
