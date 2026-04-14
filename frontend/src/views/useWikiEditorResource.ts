import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/api/httpClient";
import { wikiRepository } from "@/api/wikiApi";
import type { PageSummary, TableOption, WikiPage } from "@/types/wiki";
import { createEmptyTables, createEmptyWikiPage } from "@/utils/wikiDefaults";

export type WikiResourceStatus = "loading" | "ready" | "error";
export type SidebarDataState = "ready" | "loading" | "error" | "unsupported";

interface WikiEditorResource {
  page: WikiPage;
  pages: PageSummary[];
  tables: TableOption[];
  status: WikiResourceStatus;
  commentsStatus: SidebarDataState;
  backlinksStatus: SidebarDataState;
  historyStatus: SidebarDataState;
  errorMessage: string | null;
  reload: () => void;
  replacePage: (page: WikiPage) => void;
  replacePages: (pages: PageSummary[]) => void;
  upsertPageSummary: (entry: PageSummary) => void;
}

const DEFAULT_PAGE_ID = (import.meta.env.VITE_DEFAULT_PAGE_ID as string | undefined)?.trim() || "";
const DEFAULT_SPACE_ID = (import.meta.env.VITE_TABLES_SPACE_ID as string | undefined)?.trim() || "demo-space";

function resolveSidebarState(error: unknown): SidebarDataState {
  if (error instanceof ApiError && (error.status === 404 || error.status === 405 || error.status === 501)) {
    return "unsupported";
  }

  return "error";
}

export function useWikiEditorResource(pageId = DEFAULT_PAGE_ID): WikiEditorResource {
  const [page, setPage] = useState<WikiPage>(createEmptyWikiPage);
  const [pages, setPages] = useState<PageSummary[]>([]);
  const [tables, setTables] = useState<TableOption[]>(createEmptyTables);
  const [status, setStatus] = useState<WikiResourceStatus>("loading");
  const [commentsStatus, setCommentsStatus] = useState<SidebarDataState>("loading");
  const [backlinksStatus, setBacklinksStatus] = useState<SidebarDataState>("loading");
  const [historyStatus, setHistoryStatus] = useState<SidebarDataState>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setStatus("loading");
      setCommentsStatus("loading");
      setBacklinksStatus("loading");
      setHistoryStatus("loading");
      setErrorMessage(null);
      // Clear previous page immediately on route switch to avoid showing stale content
      // while the next page is loading.
      if (pageId) {
        setPage(createEmptyWikiPage());
      }

      try {
        if (!pageId) {
          const [tableResponse, pagesResponse] = await Promise.allSettled([
            wikiRepository.getTables("", controller.signal),
            wikiRepository.getPages(DEFAULT_SPACE_ID, controller.signal),
          ]);

          const draftPage = createEmptyWikiPage();
          draftPage.spaceId = DEFAULT_SPACE_ID;

          setPage(draftPage);
          setTables(tableResponse.status === "fulfilled" ? tableResponse.value : createEmptyTables());
          setPages(pagesResponse.status === "fulfilled" ? pagesResponse.value : []);
          setCommentsStatus("unsupported");
          setBacklinksStatus("unsupported");
          setHistoryStatus("unsupported");
          setStatus("ready");
          return;
        }

        const nextPage = await wikiRepository.getPage(pageId, controller.signal);

        const [backlinksResponse, graphResponse, commentsResponse, revisionsResponse, tableResponse, pagesResponse] = await Promise.allSettled([
          wikiRepository.getBacklinks(pageId, controller.signal),
          wikiRepository.getPageGraph(pageId, controller.signal),
          wikiRepository.getComments(pageId, controller.signal),
          wikiRepository.getRevisions(pageId, controller.signal),
          wikiRepository.getTables("", controller.signal),
          wikiRepository.getPages(nextPage.spaceId, controller.signal),
        ]);

        if (backlinksResponse.status === "fulfilled") {
          nextPage.backlinks = backlinksResponse.value;
          setBacklinksStatus("ready");
        } else {
          setBacklinksStatus(resolveSidebarState(backlinksResponse.reason));
        }

        if (graphResponse.status === "fulfilled") {
          nextPage.graph = graphResponse.value;
        }

        if (commentsResponse.status === "fulfilled") {
          nextPage.comments = commentsResponse.value;
          setCommentsStatus("ready");
        } else {
          setCommentsStatus(resolveSidebarState(commentsResponse.reason));
        }

        if (revisionsResponse.status === "fulfilled") {
          nextPage.revisions = revisionsResponse.value;
          setHistoryStatus("ready");
        } else {
          setHistoryStatus(resolveSidebarState(revisionsResponse.reason));
        }

        setPage(nextPage);
        setTables(tableResponse.status === "fulfilled" ? tableResponse.value : createEmptyTables());
        setPages(pagesResponse.status === "fulfilled" ? pagesResponse.value : []);
        setStatus("ready");
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setPage(createEmptyWikiPage());
        setPages([]);
        setTables(createEmptyTables());
        setStatus("error");
        setCommentsStatus("error");
        setBacklinksStatus("error");
        setHistoryStatus("error");
        setErrorMessage(error instanceof Error ? error.message : "Не удалось загрузить данные редактора.");
      }
    }

    void load();

    return () => controller.abort();
  }, [pageId, requestVersion]);

  return {
    page,
    pages,
    tables,
    status,
    commentsStatus,
    backlinksStatus,
    historyStatus,
    errorMessage,
    reload: () => setRequestVersion((value) => value + 1),
    replacePage: useCallback((nextPage: WikiPage) => setPage(nextPage), []),
    replacePages: useCallback((nextPages: PageSummary[]) => setPages(nextPages), []),
    upsertPageSummary: useCallback((entry: PageSummary) => {
      setPages((prev) => {
        const index = prev.findIndex((item) => item.id === entry.id);
        if (index >= 0) {
          const next = [...prev];
          next[index] = entry;
          return next;
        }
        return [entry, ...prev];
      });
    }, []),
  };
}
