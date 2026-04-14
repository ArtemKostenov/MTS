import type { EmbeddedTable, TableOption, WikiPage } from "@/types/wiki";

export function createEmptyEmbeddedTable(title = "Таблица еще не подключена"): EmbeddedTable {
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

export function createEmptyWikiPage(): WikiPage {
  return {
    id: "draft-page",
    spaceId: "demo-space",
    title: "Новая страница",
    slug: "new-page",
    description: "Опишите цель страницы, а затем подключите данные из MWS Tables и API.",
    contentJson: "",
    contentVersion: 0,
    backendStatus: "draft",
    body: [],
    quote: "Здесь появится ключевая мысль или важный callout после загрузки данных.",
    saveStatus: "saved",
    collaborators: [],
    comments: [],
    backlinks: [],
    graph: { nodes: [], edges: [] },
    revisions: [],
    table: createEmptyEmbeddedTable(),
    images: [],
    createdBy: null,
    updatedBy: null,
    createdAt: null,
    updatedAt: null,
  };
}

export function createEmptyTables(): TableOption[] {
  return [];
}
