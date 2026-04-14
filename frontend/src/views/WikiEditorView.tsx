import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import type { Editor as TiptapEditor } from "@tiptap/react";
import {
  AlertTriangle,
  FileText,
  LoaderCircle,
  MessageSquarePlus,
  Plus,
  Save,
  Search,
  Share2,
  Sparkles,
  Trash2,
  WifiOff,
} from "lucide-react";
import { wikiRepository } from "@/api/wikiApi";
import { createTableEmbedNode, getEmbeddedTables, parseWikiContent, updateTableCellInContentJson, updateTableEmbedInContentJson } from "@/api/wikiContent";
import { ApiError } from "@/api/httpClient";
import { BottomBar } from "@/components/BottomBar";
import { CommentAccessPopover } from "@/components/CommentAccessPopover";
import { CommentHistoryModal } from "@/components/CommentHistoryModal";
import { CollaboratorStack } from "@/components/CollaboratorStack";
import { CollaborationOverlay } from "@/components/CollaborationOverlay";
import { DraftConflictCard } from "@/components/DraftConflictCard";
import { EditorSurfaceBoundary } from "@/components/EditorSurfaceBoundary";
import { EditorToolbar } from "@/components/EditorToolbar";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { ImageUploadModal } from "@/components/ImageUploadModal";
import { LeftSidebar } from "@/components/LeftSidebar";
import { RichTextEditor } from "@/components/RichTextEditor";
import { MentionPicker } from "@/components/MentionPicker";
import { Badge } from "@/components/primitives/Badge";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import { InputShell } from "@/components/primitives/InputShell";
import { ReconnectBanner } from "@/components/ReconnectBanner";
import { RightSidebar } from "@/components/RightSidebar";
import { StatusBadge } from "@/components/StatusBadge";
import { TablePickerModal } from "@/components/TablePickerModal";
import { ToastStack, type ToastItem } from "@/components/ToastStack";
import type { EditorDraft, EmbeddedTable, PageImage, PageSummary, SidebarTab, TableOption, TableViewOption, WikiPage } from "@/types/wiki";
import { createEmptyEmbeddedTable } from "@/utils/wikiDefaults";
import { useWikiCollaboration } from "@/views/useWikiCollaboration";
import { useWikiEditorResource } from "@/views/useWikiEditorResource";

type EditorMode =
  | "comments"
  | "comments-empty"
  | "comments-loading"
  | "comments-error"
  | "backlinks"
  | "backlinks-empty"
  | "backlinks-loading"
  | "history"
  | "history-modal"
  | "comment-access"
  | "offline"
  | "draft-recovery"
  | "draft-conflict"
  | "reconnecting"
  | "sync-error"
  | "table-deleted"
  | "table-no-access"
  | "mention-broken"
  | "collaboration"
  | "image-upload"
  | "image-uploading"
  | "image-upload-error"
  | "image-upload-success";

function normalizeEditorText(body: string[]) {
  return body.join("\n\n").trim();
}

function formatDateTime(value?: string | null) {
  if (!value) {
    return "Только что";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parsed);
}

function uniquifyPageTitleForSpace(desiredTitle: string, existingPages: PageSummary[]): string {
  const base = desiredTitle.trim() || "Новая страница";
  let candidate = base;
  let suffix = 1;
  const lowered = (value: string) => value.toLowerCase();
  while (existingPages.some((item) => lowered(item.title) === lowered(candidate))) {
    candidate = `${base} (${suffix})`;
    suffix += 1;
  }
  return candidate;
}

const defaultTableViewId = (import.meta.env.VITE_TABLES_DEFAULT_VIEW_ID as string | undefined)?.trim() || "";

export function WikiEditorView({ mode }: { mode: EditorMode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { pageId } = useParams();
  const { page, pages, tables, status, commentsStatus, backlinksStatus, historyStatus, errorMessage, reload, replacePage, upsertPageSummary } =
    useWikiEditorResource(pageId);
  const [activeTab, setActiveTab] = useState<SidebarTab>("comments");
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [selectedTable, setSelectedTable] = useState("");
  const [selectedTableDetails, setSelectedTableDetails] = useState<TableOption | null>(null);
  const [selectedTablePreview, setSelectedTablePreview] = useState<EmbeddedTable | null>(null);
  const [tableViews, setTableViews] = useState<TableViewOption[]>([]);
  const [selectedTableViewId, setSelectedTableViewId] = useState("");
  const [tableSearch, setTableSearch] = useState("");
  const [tableSearchResults, setTableSearchResults] = useState<TableOption[]>(tables);
  const [tableSearchLoading, setTableSearchLoading] = useState(false);
  const [tablePreviewLoading, setTablePreviewLoading] = useState(false);
  const [tableSearchError, setTableSearchError] = useState<string | null>(null);
  const [tablePreviewError, setTablePreviewError] = useState<string | null>(null);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionResults, setMentionResults] = useState<PageSummary[]>([]);
  const [selectedMention, setSelectedMention] = useState<PageSummary | null>(null);
  const [mentionLoading, setMentionLoading] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [globalSearchQuery, setGlobalSearchQuery] = useState("");
  const [globalSearchResults, setGlobalSearchResults] = useState<PageSummary[]>([]);
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<WikiPage["saveStatus"]>("saved");
  const [hasLocalDraft, setHasLocalDraft] = useState(false);
  const [savedDrafts, setSavedDrafts] = useState<EditorDraft[]>([]);
  const [editorDocumentJson, setEditorDocumentJson] = useState("");
  const [editorText, setEditorText] = useState("");
  const [draftTitle, setDraftTitle] = useState("Новая страница");
  const [pageImages, setPageImages] = useState<PageImage[]>([]);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [hasPendingUserChanges, setHasPendingUserChanges] = useState(false);
  const [isCreatingPage, setIsCreatingPage] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isCreatingComment, setIsCreatingComment] = useState(false);
  const [replyingThreadId, setReplyingThreadId] = useState<string | null>(null);
  const [commentHistoryItems, setCommentHistoryItems] = useState(page.comments);
  const [commentHistoryLoading, setCommentHistoryLoading] = useState(false);
  const [commentHistoryError, setCommentHistoryError] = useState<string | null>(null);
  const [previewRevisionId, setPreviewRevisionId] = useState<string | null>(null);
  const [activePreviewRevisionId, setActivePreviewRevisionId] = useState<string | null>(null);
  const [previewRevisionPage, setPreviewRevisionPage] = useState<WikiPage | null>(null);
  const [restoringRevisionId, setRestoringRevisionId] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const saveTimerRef = useRef<number | null>(null);
  const tableSearchTimerRef = useRef<number | null>(null);
  const mentionSearchTimerRef = useRef<number | null>(null);
  const globalSearchTimerRef = useRef<number | null>(null);
  const tableRowsRequestRef = useRef<string | null>(null);
  const lastSavedTextRef = useRef("");
  const lastSavedTitleRef = useRef("");
  const lastSavedContentJsonRef = useRef("");
  const [richTextEditor, setRichTextEditor] = useState<TiptapEditor | null>(null);
  const mentionSectionRef = useRef<HTMLDivElement | null>(null);
  const localDraftAppliedRef = useRef<string | null>(null);
  const allowProgrammaticContentUpdateRef = useRef(false);
  const tableHydrationAttemptedRef = useRef<Set<string>>(new Set());
  const pageRef = useRef(page);
  const hydratedPageIdRef = useRef<string | null>(null);
  const editorDocumentJsonRef = useRef(editorDocumentJson);
  const editorTextRef = useRef(editorText);
  const draftTitleRef = useRef(draftTitle);
  const embeddedTables = useMemo(() => getEmbeddedTables(editorDocumentJson), [editorDocumentJson]);

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  useEffect(() => {
    editorDocumentJsonRef.current = editorDocumentJson;
  }, [editorDocumentJson]);

  useEffect(() => {
    editorTextRef.current = editorText;
  }, [editorText]);

  useEffect(() => {
    draftTitleRef.current = draftTitle;
  }, [draftTitle]);

  const localDraftKey = useMemo(
    () => `wikilive:draft:${page.id !== "draft-page" ? page.id : page.spaceId || "demo-space"}`,
    // For existing pages, key should be stable by page id only.
    // Using spaceId here can cause key flapping when backend payload omits/changes it,
    // which re-applies local draft repeatedly and triggers autosave loops.
    [page.id],
  );

  const handleRemoteContent = useCallback(
    (nextContentJson: string) => {
      if (nextContentJson === lastSavedContentJsonRef.current && nextContentJson === editorDocumentJson) {
        return;
      }

      const parsedContent = parseWikiContent(nextContentJson);
      const nextEditorText = normalizeEditorText(parsedContent.body);

      lastSavedTextRef.current = nextEditorText;
      lastSavedContentJsonRef.current = nextContentJson;
      setEditorDocumentJson(nextContentJson);
      setEditorText(nextEditorText);
      setPageImages(parsedContent.images);
      setSaveStatus("saved");
      setMutationError(null);
      setHasPendingUserChanges(false);

      replacePage({
        ...pageRef.current,
        contentJson: nextContentJson,
        description: parsedContent.description,
        body: parsedContent.body,
        quote: parsedContent.quote,
        table: parsedContent.table ?? createEmptyEmbeddedTable(),
        images: parsedContent.images,
      });
    },
    [editorDocumentJson, replacePage],
  );

  const { collaborators, remoteCollaborators, socketStatus, publishCursor } = useWikiCollaboration({
    pageId: page.id !== "draft-page" ? page.id : undefined,
    contentJson: editorDocumentJson,
    enabled: status === "ready" && page.id !== "draft-page",
    onRemoteContent: handleRemoteContent,
  });

  useEffect(() => {
    const isPageSwitch = hydratedPageIdRef.current !== page.id;
    setSaveStatus(page.saveStatus);
    const nextEditorText = normalizeEditorText(page.body);
    if (isPageSwitch) {
      lastSavedTextRef.current = nextEditorText;
      lastSavedContentJsonRef.current = page.contentJson;
      if (page.title) {
        lastSavedTitleRef.current = page.title;
      }
    }
    setPageImages(page.images);

    // Hydrate editor state only when switching to another page.
    // On same page, replacePage(...) may carry backend-normalized contentJson and
    // cause content ping-pong (and endless autosave scheduling).
    const shouldHydrateContent = isPageSwitch;
    const shouldHydrateTitle = isPageSwitch;
    const shouldHydrateText = isPageSwitch;
    if (shouldHydrateContent) {
      setEditorDocumentJson(page.contentJson);
    }

    if (shouldHydrateText) {
      setEditorText(nextEditorText);
    }

    if (page.title && shouldHydrateTitle) {
      setDraftTitle(page.title);
    }

    hydratedPageIdRef.current = page.id;
    if (isPageSwitch) {
      setHasPendingUserChanges(false);
      tableHydrationAttemptedRef.current.clear();
    }
  }, [page.body, page.contentJson, page.id, page.images, page.saveStatus, page.title]);

  useEffect(() => {
    setCommentHistoryItems(page.comments);
  }, [page.comments]);

  useEffect(() => {
    const parsedContent = parseWikiContent(editorDocumentJson);
    setPageImages(parsedContent.images);
  }, [editorDocumentJson]);

  useEffect(() => {
    localDraftAppliedRef.current = null;
  }, [localDraftKey]);

  useEffect(() => {
    if (status !== "ready" || page.id === "draft-page") {
      setSavedDrafts([]);
      return;
    }

    let cancelled = false;
    async function loadDrafts() {
      try {
        const drafts = await wikiRepository.getDrafts(page.id);
        if (!cancelled) {
          setSavedDrafts(drafts);
        }
      } catch {
        if (!cancelled) {
          setSavedDrafts([]);
        }
      }
    }

    void loadDrafts();
    return () => {
      cancelled = true;
    };
  }, [page.id, status]);

  useEffect(() => {
    if (typeof window === "undefined" || status !== "ready") {
      return;
    }

    if (localDraftAppliedRef.current === localDraftKey) {
      return;
    }

    const storedValue = window.localStorage.getItem(localDraftKey);
    if (!storedValue) {
      setHasLocalDraft(false);
      localDraftAppliedRef.current = localDraftKey;
      return;
    }

    try {
      const storedDraft = JSON.parse(storedValue) as { title?: string; contentJson?: string };
      const storedTitle = storedDraft.title?.trim() || "";
      const storedContentJson = storedDraft.contentJson || "";

      if (storedTitle && storedContentJson && (storedTitle !== page.title || storedContentJson !== page.contentJson)) {
        const parsedContent = parseWikiContent(storedContentJson);
        setDraftTitle(storedTitle);
        setEditorDocumentJson(storedContentJson);
        setEditorText(normalizeEditorText(parsedContent.body));
        setPageImages(parsedContent.images);
        replacePage({
          ...page,
          title: storedTitle,
          contentJson: storedContentJson,
          body: parsedContent.body,
          description: parsedContent.description,
          quote: parsedContent.quote,
          table: parsedContent.table ?? page.table,
          images: parsedContent.images,
        });
        setHasLocalDraft(true);
      } else {
        setHasLocalDraft(false);
      }
    } catch {
      window.localStorage.removeItem(localDraftKey);
      setHasLocalDraft(false);
    }

    localDraftAppliedRef.current = localDraftKey;
  }, [localDraftKey, page, replacePage, status]);

  useEffect(() => {
    if (typeof window === "undefined" || status !== "ready") {
      return;
    }

    const hasUnsavedChanges = editorDocumentJson !== lastSavedContentJsonRef.current || draftTitle !== lastSavedTitleRef.current;

    if (!hasUnsavedChanges) {
      window.localStorage.removeItem(localDraftKey);
      setHasLocalDraft(false);
      return;
    }

    const timer = window.setTimeout(() => {
      window.localStorage.setItem(
        localDraftKey,
        JSON.stringify({
          title: draftTitle,
          contentJson: editorDocumentJson,
          savedAt: new Date().toISOString(),
        }),
      );
      setHasLocalDraft(true);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [draftTitle, editorDocumentJson, localDraftKey, status]);

  useEffect(() => {
    const nextTab: SidebarTab =
      mode === "backlinks" ? "backlinks" : mode === "history" ? "history" : "comments";
    setActiveTab(nextTab);
  }, [mode]);

  useEffect(() => {
    if (tables.length > 0 && !selectedTable) {
      setSelectedTable(tables[0].id);
    }
    setTableSearchResults(tables);
  }, [selectedTable, tables]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("tablePicker") === "1") {
      setTableModalOpen(true);
    }
  }, [location.search]);

  useEffect(() => {
    setMentionResults(pages.slice(0, 6));
    setGlobalSearchResults(pages.slice(0, 8));
    if (!selectedMention && pages[0]) {
      setSelectedMention(pages[0]);
    }
  }, [pages, selectedMention]);

  useEffect(() => {
    if (!tableModalOpen) {
      return;
    }

    if (tableSearchTimerRef.current) {
      window.clearTimeout(tableSearchTimerRef.current);
    }

    tableSearchTimerRef.current = window.setTimeout(async () => {
      try {
        setTableSearchLoading(true);
        setTableSearchError(null);
        const results = await wikiRepository.getTables(tableSearch);
        setTableSearchResults(results);
        if (!selectedTable && results[0]) {
          setSelectedTable(results[0].id);
        }
      } catch (error) {
        setTableSearchError(error instanceof Error ? error.message : "Не удалось выполнить поиск таблиц.");
      } finally {
        setTableSearchLoading(false);
      }
    }, 350);

    return () => {
      if (tableSearchTimerRef.current) {
        window.clearTimeout(tableSearchTimerRef.current);
      }
    };
  }, [selectedTable, tableModalOpen, tableSearch]);

  useEffect(() => {
    if (!mentionQuery.trim()) {
      setMentionResults(pages.slice(0, 6));
      setMentionLoading(false);
      return;
    }

    if (mentionSearchTimerRef.current) {
      window.clearTimeout(mentionSearchTimerRef.current);
    }

    mentionSearchTimerRef.current = window.setTimeout(async () => {
      try {
        setMentionLoading(true);
        const results = await wikiRepository.searchPages(mentionQuery.trim(), page.spaceId || "demo-space");
        setMentionResults(results);
      } catch {
        setMentionResults([]);
      } finally {
        setMentionLoading(false);
      }
    }, 300);

    return () => {
      if (mentionSearchTimerRef.current) {
        window.clearTimeout(mentionSearchTimerRef.current);
      }
    };
  }, [mentionQuery, page.spaceId, pages]);

  useEffect(() => {
    if (!globalSearchOpen) {
      return;
    }

    if (!globalSearchQuery.trim()) {
      setGlobalSearchResults(pages.slice(0, 8));
      setGlobalSearchLoading(false);
      return;
    }

    if (globalSearchTimerRef.current) {
      window.clearTimeout(globalSearchTimerRef.current);
    }

    globalSearchTimerRef.current = window.setTimeout(async () => {
      try {
        setGlobalSearchLoading(true);
        const results = await wikiRepository.searchPages(globalSearchQuery.trim(), page.spaceId || "demo-space");
        setGlobalSearchResults(results);
      } catch {
        setGlobalSearchResults([]);
      } finally {
        setGlobalSearchLoading(false);
      }
    }, 250);

    return () => {
      if (globalSearchTimerRef.current) {
        window.clearTimeout(globalSearchTimerRef.current);
      }
    };
  }, [globalSearchOpen, globalSearchQuery, page.spaceId, pages]);

  useEffect(() => {
    if (mode !== "history-modal" || page.id === "draft-page") {
      return;
    }

    let cancelled = false;

    async function loadCommentHistory() {
      try {
        setCommentHistoryLoading(true);
        setCommentHistoryError(null);
        const history = await wikiRepository.getCommentHistory(page.id);
        if (!cancelled) {
          setCommentHistoryItems(history);
        }
      } catch (error) {
        if (!cancelled) {
          setCommentHistoryError(error instanceof Error ? error.message : "Не удалось загрузить историю комментариев.");
        }
      } finally {
        if (!cancelled) {
          setCommentHistoryLoading(false);
        }
      }
    }

    void loadCommentHistory();

    return () => {
      cancelled = true;
    };
  }, [mode, page.id]);

  useEffect(() => {
    if (toasts.length === 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setToasts((current) => current.slice(1));
    }, 3200);

    return () => window.clearTimeout(timer);
  }, [toasts]);

  const filteredPages = useMemo(() => {
    const pageItems = pages.map((pageItem) =>
      pageItem.id === page.id
        ? {
            ...pageItem,
            title: draftTitle.trim() || pageItem.title,
            updatedAt: page.updatedAt ?? pageItem.updatedAt ?? null,
          }
        : pageItem,
    );

    const normalizedQuery = sidebarSearch.trim().toLowerCase();
    if (!normalizedQuery) {
      return pageItems;
    }

    return pageItems.filter((pageItem) => pageItem.title.toLowerCase().includes(normalizedQuery) || pageItem.slug.toLowerCase().includes(normalizedQuery));
  }, [draftTitle, page.id, page.updatedAt, pages, sidebarSearch]);

  const pushToast = useCallback((title: string, description?: string, tone: ToastItem["tone"] = "info") => {
    setToasts((current) => [
      ...current,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        title,
        description,
        tone,
      },
    ]);
  }, []);

  const refreshPageLinks = useCallback(
    async (pageId: string) => {
      const [backlinksResult, graphResult] = await Promise.allSettled([
        wikiRepository.getBacklinks(pageId),
        wikiRepository.getPageGraph(pageId),
      ]);

      return {
        backlinks: backlinksResult.status === "fulfilled" ? backlinksResult.value : pageRef.current.backlinks,
        graph: graphResult.status === "fulfilled" ? graphResult.value : pageRef.current.graph,
      };
    },
    [],
  );

  useEffect(() => {
    if (!tableModalOpen || !selectedTable) {
      return;
    }

    let cancelled = false;

    async function loadSelectedTable() {
      try {
        setTablePreviewLoading(true);
        setTablePreviewError(null);
        const [table, views] = await Promise.all([wikiRepository.getTable(selectedTable), wikiRepository.getTableViews(selectedTable)]);
        if (!cancelled) {
          setSelectedTableDetails(table);
          setTableViews(views);
          setSelectedTableViewId((current) => {
            if (current && views.some((view) => view.id === current)) {
              return current;
            }
            return views[0]?.id || defaultTableViewId;
          });
        }
      } catch (error) {
        if (!cancelled) {
          setSelectedTableDetails(null);
          setSelectedTablePreview(null);
          setTableViews([]);
          setSelectedTableViewId("");
          setTablePreviewError(error instanceof Error ? error.message : "Не удалось загрузить metadata таблицы.");
        }
      } finally {
        if (!cancelled) {
          setTablePreviewLoading(false);
        }
      }
    }

    void loadSelectedTable();

    return () => {
      cancelled = true;
    };
  }, [selectedTable, tableModalOpen]);

  useEffect(() => {
    if (!tableModalOpen || !selectedTable || !selectedTableDetails) {
      return;
    }

    let cancelled = false;

    async function loadTablePreview() {
      try {
        setTablePreviewLoading(true);
        setTablePreviewError(null);
        const resolvedViewId =
          selectedTableViewId && tableViews.some((view) => view.id === selectedTableViewId) ? selectedTableViewId : "";
        const preview = await wikiRepository.getTablePreview(selectedTable, selectedTableDetails!.title, resolvedViewId || undefined);
        if (!cancelled) {
          setSelectedTablePreview(preview);
        }
      } catch (error) {
        if (!cancelled) {
          setSelectedTablePreview(null);
          setTablePreviewError(error instanceof Error ? error.message : "Не удалось загрузить preview таблицы.");
        }
      } finally {
        if (!cancelled) {
          setTablePreviewLoading(false);
        }
      }
    }

    void loadTablePreview();

    return () => {
      cancelled = true;
    };
  }, [selectedTable, selectedTableDetails, selectedTableViewId, tableModalOpen, tableViews]);

  useEffect(() => {
    if (mode === "offline" || mode === "sync-error" || status !== "ready" || pageRef.current.id === "draft-page") {
      return;
    }

    if (!hasPendingUserChanges) {
      return;
    }

    const hasTitleChanges = draftTitle !== lastSavedTitleRef.current;
    const hasTextChanges = editorText !== lastSavedTextRef.current;
    if (!hasTitleChanges && !hasTextChanges) {
      setHasPendingUserChanges(false);
      return;
    }

    setSaveStatus("saving");
    setMutationError(null);

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      try {
        const currentPage = pageRef.current;
        const nextTitle = draftTitle.trim() || currentPage.title;
               const savedPage = await wikiRepository.updatePage(currentPage.id, {
          title: nextTitle,
          contentJson: editorDocumentJson,
          contentText: editorText,
          baseContentVersion: currentPage.contentVersion,
        });
        const nextLinks = await refreshPageLinks(currentPage.id);
        lastSavedTextRef.current = editorText;
        const resolvedTitle = savedPage.title;
        lastSavedTitleRef.current = resolvedTitle;
        setDraftTitle(resolvedTitle);
        upsertPageSummary({
          id: savedPage.id,
          title: savedPage.title,
          slug: savedPage.slug,
          updatedAt: savedPage.updatedAt ?? null,
        });
        // Compare against local editor JSON to avoid save loops when backend
        // returns semantically same but differently serialized content.
        lastSavedContentJsonRef.current = editorDocumentJson;
        replacePage({
          ...savedPage,
          backlinks: nextLinks.backlinks,
          graph: nextLinks.graph,
          comments: currentPage.comments,
          collaborators: currentPage.collaborators,
          revisions: currentPage.revisions,
          table: savedPage.table,
          images: savedPage.images,
        });
        setSaveStatus("saved");
        setHasPendingUserChanges(false);
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          setSaveStatus("error");
          await handleRemoteConflict();
          return;
        }
        setSaveStatus("error");
        setMutationError(error instanceof Error ? error.message : "Не удалось сохранить документ.");
      }
    }, 1200);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [draftTitle, editorDocumentJson, editorText, handleRemoteConflict, hasPendingUserChanges, mode, refreshPageLinks, replacePage, status, upsertPageSummary]);

  const sourcePage = previewRevisionPage ?? page;

  const derivedPage = useMemo(() => {
    const next = structuredClone(sourcePage) as WikiPage;
    next.saveStatus = saveStatus;
    next.collaborators = collaborators;

    if (status === "loading") {
      next.table.status = "loading";
    }

    if (mode === "offline") {
      next.saveStatus = "offline";
    }

    if (mode === "sync-error") {
      next.saveStatus = "error";
    }

    if (mode === "table-deleted") {
      next.table.status = "deleted";
    }

    if (mode === "table-no-access") {
      next.table.status = "no-access";
      next.table.title = "Источник таблицы недоступен";
      next.table.rows = [];
    }

    if (mode === "comments-empty") {
      next.comments = [];
    }

    if (mode === "backlinks-empty") {
      next.backlinks = [];
    }

    if (status === "error") {
      next.comments = [];
      next.backlinks = [];
      next.revisions = [];
      next.table.rows = [];
      if (mode !== "table-deleted" && mode !== "table-no-access") {
        next.table.status = "empty";
      }
    }

    next.body = editorText
      ? editorText
          .split(/\n{2,}/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
      : [];

    return next;
  }, [sourcePage, saveStatus, mode, status, editorText, collaborators]);

  const pageMetaItems = useMemo(() => {
    const items = [
      { label: "Пространство", value: derivedPage.spaceId || "demo-space" },
      { label: "Обновлено", value: formatDateTime(derivedPage.updatedAt) },
    ];

    return items.filter((item) => Boolean(item.value));
  }, [derivedPage.slug, derivedPage.spaceId, derivedPage.updatedAt]);

  const showBottomBar = mode === "history" || Boolean(previewRevisionPage);
  const showSyncErrorBanner = mode === "sync-error";
  const showOfflineBanner = mode === "offline";
  const showCollaboration = mode === "collaboration";
  const showReadOnlyMode = mode === "history" || Boolean(previewRevisionPage);
  const showReconnectBanner = mode === "reconnecting";
  const commentsState =
    mode === "comments-loading" ? "loading" : mode === "comments-error" ? "error" : status === "loading" ? "loading" : status === "error" ? "error" : commentsStatus;
  const backlinksState =
    mode === "backlinks-loading" ? "loading" : status === "loading" ? "loading" : status === "error" ? "error" : backlinksStatus;
  const revisionState = status === "loading" ? "loading" : status === "error" ? "error" : historyStatus;
  const imageModalMode =
    mode === "image-uploading"
      ? "uploading"
      : mode === "image-upload-error"
        ? "error"
        : mode === "image-upload-success"
          ? "success"
          : "idle";

  const showIntegrationError = status === "error";
  const showShellLoading = status === "loading";

  async function handleCreatePage() {
    try {
      setIsCreatingPage(true);
      setMutationError(null);
      const titleToCreate = uniquifyPageTitleForSpace(draftTitle, pages);
      const createdPage = await wikiRepository.createPage({
        spaceId: page.spaceId || "demo-space",
        title: titleToCreate,
        contentJson: editorDocumentJson,
      });

      replacePage(createdPage);
      upsertPageSummary({
        id: createdPage.id,
        title: createdPage.title,
        slug: createdPage.slug,
        updatedAt: createdPage.updatedAt ?? null,
      });
      setDraftTitle(createdPage.title);
      lastSavedTextRef.current = normalizeEditorText(createdPage.body);
      lastSavedTitleRef.current = createdPage.title;
      lastSavedContentJsonRef.current = createdPage.contentJson;
      setSaveStatus("saved");
      pushToast("Страница создана", `«${createdPage.title}» готова к редактированию.`, "success");
      navigate(`/editor/${createdPage.id}`);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось создать страницу.");
    } finally {
      setIsCreatingPage(false);
    }
  }

  async function handleQuickCreatePage() {
    try {
      setIsCreatingPage(true);
      setMutationError(null);
      const titleToCreate = uniquifyPageTitleForSpace("Новая страница", pages);
      const createdPage = await wikiRepository.createPage({
        spaceId: page.spaceId || "demo-space",
        title: titleToCreate,
        contentJson: "",
      });

      replacePage(createdPage);
      upsertPageSummary({
        id: createdPage.id,
        title: createdPage.title,
        slug: createdPage.slug,
        updatedAt: createdPage.updatedAt ?? null,
      });
      setDraftTitle(createdPage.title);
      lastSavedTextRef.current = normalizeEditorText(createdPage.body);
      lastSavedTitleRef.current = createdPage.title;
      lastSavedContentJsonRef.current = createdPage.contentJson;
      pushToast("Создана новая страница", `Открываем «${createdPage.title}».`, "success");
      navigate(`/editor/${createdPage.id}`);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось создать новую страницу.");
    } finally {
      setIsCreatingPage(false);
    }
  }

  async function handleManualSave() {
    if (page.id === "draft-page") {
      await handleCreatePage();
      return;
    }

    try {
      setSaveStatus("saving");
      setMutationError(null);
      const savedPage = await wikiRepository.updatePage(page.id, {
        title: draftTitle.trim() || page.title,
        contentJson: editorDocumentJson,
        contentText: editorText,
        baseContentVersion: page.contentVersion,
      });
      const nextLinks = await refreshPageLinks(page.id);
      lastSavedTextRef.current = editorText;
      lastSavedTitleRef.current = savedPage.title;
      setDraftTitle(savedPage.title);
      upsertPageSummary({
        id: savedPage.id,
        title: savedPage.title,
        slug: savedPage.slug,
        updatedAt: savedPage.updatedAt ?? null,
      });
      lastSavedContentJsonRef.current = savedPage.contentJson;
      replacePage({
        ...savedPage,
        backlinks: nextLinks.backlinks,
        graph: nextLinks.graph,
        comments: page.comments,
        collaborators: page.collaborators,
        revisions: page.revisions,
        table: savedPage.table,
        images: savedPage.images,
      });
      setSaveStatus("saved");
      pushToast("Изменения сохранены", "Документ обновлен.", "success");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setSaveStatus("error");
        await handleRemoteConflict();
        return;
      }
      setSaveStatus("error");
      setMutationError(error instanceof Error ? error.message : "Не удалось сохранить документ.");
    }
  }

  async function handleAiAssist() {
    try {
      setIsAiLoading(true);
      setAiResult("");
      setMutationError(null);
      const result = await wikiRepository.assist({
        prompt: "Суммаризируй текст страницы и предложи одно улучшение структуры.",
        context: editorText || "Документ пока пуст.",
      });
      setAiResult(result);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось получить ответ от AI.");
    } finally {
      setIsAiLoading(false);
    }
  }

  const hydrateTablePreview = useCallback(
    async (embedId: string, tableId: string, title: string, viewId = defaultTableViewId, options?: { silent?: boolean }) => {
      const requestKey = `${embedId}:${tableId}:${viewId}`;
      if (tableRowsRequestRef.current === requestKey) {
        return;
      }

      tableRowsRequestRef.current = requestKey;
      const silent = Boolean(options?.silent);

      const loadingTable: EmbeddedTable = {
        embedId,
        id: tableId,
        title,
        badge: "MWS Tables",
        status: "loading",
        viewId: viewId || null,
        viewName: null,
        columns: [],
        rows: [],
        updatedAt: null,
      };

      if (!silent) {
        setEditorDocumentJson((current) => updateTableEmbedInContentJson(current, embedId, loadingTable));
      }

      try {
        const preview = await wikiRepository.getTablePreview(tableId, title, viewId || undefined);
        setEditorDocumentJson((current) =>
          updateTableEmbedInContentJson(current, embedId, {
            ...preview,
            embedId,
          }),
        );
      } catch (error) {
        if (error instanceof ApiError && (error.status === 404 || error.status === 405 || error.status === 501)) {
          const emptyTable: EmbeddedTable = {
            ...loadingTable,
            status: "empty",
          };
          setEditorDocumentJson((current) => updateTableEmbedInContentJson(current, embedId, emptyTable));
          return;
        }

        if (!silent) {
          setEditorDocumentJson((current) =>
            updateTableEmbedInContentJson(current, embedId, {
              ...loadingTable,
              status: "stale",
            }),
          );
        }
      } finally {
        tableRowsRequestRef.current = null;
      }
    },
    [],
  );

  async function handleRemoteConflict() {
    try {
      const latestPage = await wikiRepository.getPage(page.id);
      const nextLinks = await refreshPageLinks(page.id);
      replacePage({
        ...latestPage,
        backlinks: nextLinks.backlinks,
        graph: nextLinks.graph,
        comments: page.comments,
        collaborators: page.collaborators,
        revisions: page.revisions,
      });
      pushToast("Обнаружен конфликт сохранения", "Свежая серверная версия загружена. Ваш локальный черновик сохранён в браузере.", "warning");
    } catch {
      pushToast("Конфликт сохранения", "Серверная версия изменилась, но автоматически обновить страницу не удалось.", "warning");
    }
  }

  useEffect(() => {
    if (status !== "ready" || page.id === "draft-page" || embeddedTables.length === 0) {
      return;
    }

    const tablesToHydrate = embeddedTables.filter(
      (table) =>
        Boolean(table.embedId) &&
        table.id &&
        table.id !== "table-placeholder" &&
        table.status !== "deleted" &&
        table.status !== "no-access" &&
        (table.rows.length === 0 || table.status === "empty" || table.status === "stale"),
    );

    tablesToHydrate.forEach((table) => {
      const attemptKey = `${page.id}:${table.embedId}:${table.id}:${table.viewId ?? ""}`;
      if (tableHydrationAttemptedRef.current.has(attemptKey)) {
        return;
      }
      tableHydrationAttemptedRef.current.add(attemptKey);
      void hydrateTablePreview(table.embedId!, table.id, table.title, table.viewId ?? defaultTableViewId, { silent: true });
    });
  }, [defaultTableViewId, embeddedTables, hydrateTablePreview, page.id, status]);

  async function handleCreateComment(content: string) {
    if (page.id === "draft-page") {
      return;
    }

    try {
      setIsCreatingComment(true);
      setMutationError(null);
      await wikiRepository.createComment(page.id, {
        content,
        selection: editorText.slice(0, 120) || page.description,
      });
      const comments = await wikiRepository.getComments(page.id);
      replacePage({
        ...page,
        comments,
      });
      setCommentHistoryItems(comments);
      pushToast("Комментарий добавлен", "Новый тред появился в правой панели.", "success");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось создать комментарий.");
    } finally {
      setIsCreatingComment(false);
    }
  }

  async function handleCreateReply(commentId: string, content: string) {
    try {
      setReplyingThreadId(commentId);
      setMutationError(null);
      await wikiRepository.createReply(commentId, { content });
      const comments = await wikiRepository.getComments(page.id);
      replacePage({
        ...page,
        comments,
      });
      setCommentHistoryItems(comments);
      pushToast("Ответ отправлен", "Комментарий добавлен в тред.", "success");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось отправить ответ в тред.");
    } finally {
      setReplyingThreadId(null);
    }
  }

  async function handlePreviewRevision(revisionId: string) {
    try {
      setPreviewRevisionId(revisionId);
      setActivePreviewRevisionId(revisionId);
      setMutationError(null);
      const revisionPage = await wikiRepository.getRevision(page.id, revisionId);
      setPreviewRevisionPage({
        ...revisionPage,
        backlinks: page.backlinks,
        graph: page.graph,
        comments: page.comments,
        collaborators: page.collaborators,
        revisions: page.revisions,
        table: revisionPage.table,
      });
      pushToast("Открыт предпросмотр версии", "Документ переведен в режим просмотра выбранной ревизии.");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось открыть предпросмотр версии.");
    } finally {
      setPreviewRevisionId(null);
    }
  }

  async function handleRestoreRevision(revisionId: string) {
    try {
      setRestoringRevisionId(revisionId);
      setMutationError(null);
      const restoredPage = await wikiRepository.restoreRevision(page.id, revisionId);
      const nextLinks = await refreshPageLinks(page.id);
      replacePage({
        ...restoredPage,
        backlinks: nextLinks.backlinks,
        graph: nextLinks.graph,
        comments: page.comments,
        collaborators: page.collaborators,
        revisions: page.revisions,
        table: restoredPage.table,
      });
      setPreviewRevisionPage(null);
      setActivePreviewRevisionId(null);
      lastSavedTextRef.current = normalizeEditorText(restoredPage.body);
      lastSavedTitleRef.current = restoredPage.title;
      lastSavedContentJsonRef.current = restoredPage.contentJson;
      setEditorDocumentJson(restoredPage.contentJson);
      setEditorText(normalizeEditorText(restoredPage.body));
      setDraftTitle(restoredPage.title);
      setPageImages(restoredPage.images);
      setSaveStatus("saved");
      pushToast("Версия восстановлена", "Страница вернулась к выбранной ревизии.", "success");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось восстановить версию.");
    } finally {
      setRestoringRevisionId(null);
    }
  }

  function handleOpenPage(pageSummary: PageSummary) {
    setPreviewRevisionPage(null);
    setActivePreviewRevisionId(null);
    pushToast("Переход к странице", pageSummary.title);
    navigate(`/editor/${pageSummary.id}`);
  }

  function handleOpenBacklink(backlinkId: string) {
    setPreviewRevisionPage(null);
    setActivePreviewRevisionId(null);
    const backlinkPage = derivedPage.backlinks.find((item) => item.id === backlinkId);
    pushToast("Открываем связанную страницу", backlinkPage?.title);
    navigate(`/editor/${backlinkId}`);
  }

  async function handleSaveSnapshotDraft() {
    if (page.id === "draft-page") {
      pushToast("Сначала создайте страницу", "Черновики сохраняются после создания страницы.", "warning");
      return;
    }
    try {
      const created = await wikiRepository.createDraft(page.id, {
        label: `Черновик ${savedDrafts.length + 1}`,
        titleSnapshot: draftTitle.trim() || page.title || "Без названия",
        contentJson: editorDocumentJson,
      });
      setSavedDrafts((current) => [created, ...current].slice(0, 20));
      pushToast("Черновик сохранен", "Снимок страницы добавлен в историю черновиков.", "success");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось сохранить черновик.");
    }
  }

  function handleOpenSnapshotDraft(draftId: string) {
    const selectedDraft = savedDrafts.find((item) => item.id === draftId);
    if (!selectedDraft) {
      return;
    }
    const parsedContent = parseWikiContent(selectedDraft.contentJson);
    setDraftTitle(selectedDraft.titleSnapshot);
    setEditorDocumentJson(selectedDraft.contentJson);
    setEditorText(normalizeEditorText(parsedContent.body));
    setPageImages(parsedContent.images);
    replacePage({
      ...page,
      title: selectedDraft.titleSnapshot,
      contentJson: selectedDraft.contentJson,
      body: parsedContent.body,
      description: parsedContent.description,
      quote: parsedContent.quote,
      table: parsedContent.table ?? page.table,
      images: parsedContent.images,
    });
    pushToast("Черновик открыт", selectedDraft.label, "success");
  }

  async function handleDeleteSnapshotDraft(draftId: string) {
    if (page.id === "draft-page") {
      return;
    }
    try {
      await wikiRepository.deleteDraft(page.id, draftId);
      setSavedDrafts((current) => current.filter((item) => item.id !== draftId));
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось удалить черновик.");
    }
  }

  function handleOpenGraphPage(pageGraphNodeId: string) {
    if (!pageGraphNodeId || pageGraphNodeId === page.id) {
      return;
    }
    setPreviewRevisionPage(null);
    setActivePreviewRevisionId(null);
    navigate(`/editor/${pageGraphNodeId}`);
  }

  function handleInsertTable() {
    if (!selectedTablePreview || !richTextEditor) {
      return;
    }

    allowProgrammaticContentUpdateRef.current = true;
    setHasPendingUserChanges(true);
    richTextEditor
      .chain()
      .focus()
      .insertContent(
        createTableEmbedNode({
          ...selectedTablePreview,
          embedId: `table-embed-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        }),
      )
      .run();
    setTableModalOpen(false);
    pushToast("Таблица вставлена", `${selectedTablePreview.title} добавлена в документ.`, "success");
  }

  function handleRemoveTable() {
    pushToast("Удаление таблицы перенесено в документ", "Используйте кнопку удаления на самом встроенном блоке.", "info");
  }

  function handleStartWriting() {
    richTextEditor?.commands.focus("end");
  }

  function handleOpenMentionFlow() {
    richTextEditor?.commands.focus();
    mentionSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setMentionQuery("");
  }

  function handleSelectMention(pageSummary: PageSummary) {
    setSelectedMention(pageSummary);
    allowProgrammaticContentUpdateRef.current = true;
    setHasPendingUserChanges(true);
    richTextEditor
      ?.chain()
      .focus()
      .insertContent({
        type: "pageMention",
        attrs: {
          pageId: pageSummary.id,
          title: pageSummary.title,
          slug: pageSummary.slug,
        },
      })
      .insertContent({ type: "text", text: " " })
      .run();
    pushToast("Ссылка на страницу добавлена", `${pageSummary.title} вставлена в документ.`, "success");
  }

  function handleToolbarAction(action: string) {
    if (!richTextEditor) {
      return;
    }

    switch (action) {
      case "h1":
        richTextEditor.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case "h2":
        richTextEditor.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case "h3":
        richTextEditor.chain().focus().toggleHeading({ level: 3 }).run();
        break;
      case "paragraph":
        richTextEditor.chain().focus().setParagraph().run();
        break;
      case "bullet":
        richTextEditor.chain().focus().toggleBulletList().run();
        break;
      case "ordered":
        richTextEditor.chain().focus().toggleOrderedList().run();
        break;
      case "checklist":
        richTextEditor.chain().focus().toggleTaskList().run();
        break;
      case "bold":
        richTextEditor.chain().focus().toggleBold().run();
        break;
      case "italic":
        richTextEditor.chain().focus().toggleItalic().run();
        break;
      case "link":
        richTextEditor.chain().focus().extendMarkRange("link").setLink({ href: "https://example.com" }).run();
        if (richTextEditor.state.selection.empty) {
          richTextEditor
            .chain()
            .focus()
            .insertContent([
              {
                type: "text",
                text: "example.com",
                marks: [{ type: "link", attrs: { href: "https://example.com" } }],
              },
              { type: "text", text: " " },
            ])
            .run();
        }
        break;
      case "code":
        richTextEditor.chain().focus().toggleCodeBlock().run();
        break;
      case "quote":
        richTextEditor.chain().focus().toggleBlockquote().run();
        break;
      case "image":
        setImageModalOpen(true);
        break;
      default:
        pushToast("Действие пока недоступно", "Эта команда будет расширена в следующем проходе.");
    }
  }

  function handleInsertImage(image: PageImage) {
    if (!richTextEditor) {
      pushToast("Не удалось вставить изображение", "Редактор еще не готов.", "warning");
      return;
    }

    allowProgrammaticContentUpdateRef.current = true;
    setHasPendingUserChanges(true);
    const inserted =
      richTextEditor
        .chain()
        .focus()
        .insertContent([
          {
            type: "image",
            attrs: {
              src: image.src,
              alt: image.alt ?? undefined,
            },
          },
          { type: "paragraph" },
        ])
        .run() ||
      richTextEditor
        .chain()
        .focus()
        .setImage({
          src: image.src,
          alt: image.alt ?? undefined,
        })
        .insertContent({ type: "paragraph" })
        .run();

    if (!inserted) {
      pushToast("Не удалось вставить изображение", "Редактор не принял блок изображения.", "warning");
      return;
    }

    setImageModalOpen(false);
    pushToast("Изображение добавлено", "Блок изображения вставлен в документ.", "success");
  }

  function handleRemoveImage(imageId: string) {
    void imageId;
    pushToast("Удаление изображения перенесено в документ", "Удалите изображение прямо в редакторе.", "info");
  }

  async function handleUpdateTableCell(
    embedId: string,
    tableId: string,
    recordId: string,
    columnName: string,
    value: string,
    title: string,
    viewId?: string | null,
  ) {
    try {
      setMutationError(null);
      await wikiRepository.updateTableCell(tableId, recordId, columnName, value);
      setEditorDocumentJson((current) => updateTableCellInContentJson(current, embedId, recordId, columnName, value));
      void hydrateTablePreview(embedId, tableId, title, viewId ?? defaultTableViewId, { silent: true });
      pushToast("Ячейка обновлена", "Изменение сохранено в MWS Tables.", "success");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось сохранить ячейку в MWS Tables.");
      pushToast("Ошибка сохранения", "Изменение не отправлено в MWS Tables.", "warning");
    }
  }

  async function handleDeletePage() {
    if (page.id === "draft-page") {
      setEditorText("");
      setDraftTitle("Новая страница");
      setPageImages([]);
      replacePage({
        ...page,
        title: "Новая страница",
        body: [],
        images: [],
        table: createEmptyEmbeddedTable(),
        contentJson: "",
      });
      pushToast("Черновик очищен", "Можно начать новую страницу заново.", "success");
      return;
    }

    if (!window.confirm(`Удалить страницу "${page.title}"?`)) {
      return;
    }

    try {
      await wikiRepository.deletePage(page.id);
      navigate("/");
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : "Не удалось удалить страницу.");
    }
  }

  return (
    <div className="min-h-screen">
      <ToastStack items={toasts} />
      <header className="sticky top-0 z-30 border-b border-white/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div className="text-xl font-black tracking-tight text-accent sm:text-2xl">WikiLive</div>
            <StatusBadge status={derivedPage.saveStatus} />
            <Badge variant={socketStatus === "connected" ? "success" : socketStatus === "connecting" ? "warning" : socketStatus === "error" ? "danger" : "neutral"}>
              {socketStatus === "connected"
                ? "Коллаборация подключена"
                : socketStatus === "connecting"
                  ? "Подключаем коллаборацию"
                  : socketStatus === "error"
                    ? "Коллаборация недоступна"
                    : "Коллаборация не активна"}
            </Badge>
            <div className="relative hidden min-w-[320px] md:block">
              <InputShell icon={<Search className="h-4 w-4 text-slate-400" />}>
                <input
                  value={globalSearchQuery}
                  onChange={(event) => {
                    setGlobalSearchQuery(event.target.value);
                    setGlobalSearchOpen(true);
                  }}
                  onFocus={() => setGlobalSearchOpen(true)}
                  placeholder="Поиск по базе знаний..."
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                />
              </InputShell>
              {globalSearchOpen && (
                <Card className="absolute left-0 right-0 top-[calc(100%+12px)] z-20 p-3 shadow-panel">
                  <div className="space-y-1">
                    {globalSearchLoading ? (
                      <div className="rounded-2xl px-3 py-3 text-sm text-slate-500">
                        <LoaderCircle className="mr-2 inline h-4 w-4 animate-spin text-accent" />
                        Ищем страницы...
                      </div>
                    ) : globalSearchResults.length > 0 ? (
                      globalSearchResults.slice(0, 6).map((result) => (
                        <button
                          key={result.id}
                          type="button"
                          onClick={() => {
                            handleOpenPage(result);
                            setGlobalSearchOpen(false);
                            setGlobalSearchQuery("");
                          }}
                          className="block w-full rounded-2xl px-3 py-3 text-left transition hover:bg-slate-50"
                        >
                          <div className="text-sm font-semibold text-ink">{result.title}</div>
                          <div className="mt-1 text-xs text-slate-400">{result.updatedAt || result.slug}</div>
                        </button>
                      ))
                    ) : (
                      <div className="rounded-2xl px-3 py-3 text-sm text-slate-500">Страницы не найдены.</div>
                    )}
                    <div className="flex justify-end pt-2">
                      <Button size="sm" variant="ghost" onClick={() => setGlobalSearchOpen(false)}>
                        Закрыть поиск
                      </Button>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 lg:justify-end">
            <CollaboratorStack collaborators={derivedPage.collaborators} />
            <Button className="px-4 py-3 sm:px-5" iconLeft={<Share2 className="h-4 w-4" />}>
              Поделиться
            </Button>
          </div>
        </div>

      </header>

      <div className="mx-auto flex max-w-[1600px] flex-col items-start 2xl:flex-row">
        <LeftSidebar pages={filteredPages} currentPageId={page.id} searchValue={sidebarSearch} onSearchChange={setSidebarSearch} onCreatePage={handleQuickCreatePage} isCreatingPage={isCreatingPage} />

        <main className="w-full flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          {showShellLoading && (
            <div className="mb-6 inline-flex items-center gap-3 rounded-2xl bg-slate-100 px-5 py-4 text-sm font-medium text-slate-600">
              <Sparkles className="h-4 w-4 animate-pulse text-accent" />
              Загружаем страницу, комментарии и связанные таблицы…
            </div>
          )}

          {showIntegrationError && (
            <div className="mb-6 rounded-3xl border border-amber-200 bg-amber-50 px-5 py-5 text-sm text-amber-900">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <div className="font-semibold">Не удалось открыть страницу.</div>
                    <div className="mt-1 text-amber-800/90">
                      {errorMessage ?? "Проверьте подключение и попробуйте снова."}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={reload}>
                    Повторить запрос
                  </Button>
                  <Button onClick={handleCreatePage} disabled={isCreatingPage}>
                    {isCreatingPage ? "Создаем…" : "Создать страницу"}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {mutationError && (
            <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">
              {mutationError}
            </div>
          )}

          {hasLocalDraft && (
            <div className="mb-6 inline-flex items-center gap-3 rounded-2xl bg-sky-50 px-5 py-4 text-sm font-medium text-sky-700">
              Существует локальный черновик. Несохранённые изменения сохраняются в браузере и восстановятся после возврата.
            </div>
          )}

          {showOfflineBanner && (
            <div className="mb-6 inline-flex items-center gap-3 rounded-2xl bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800">
              <WifiOff className="h-4 w-4" />
              Нет подключения. Изменения сохраняются локально.
            </div>
          )}

          {showSyncErrorBanner && (
            <div className="mb-6 inline-flex items-center gap-3 rounded-2xl bg-rose-50 px-5 py-4 text-sm font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              Не удалось синхронизировать изменения. Проверьте подключение и повторите попытку.
            </div>
          )}

          {showReconnectBanner && <ReconnectBanner />}

          <EditorToolbar
            onOpenTable={() => setTableModalOpen(true)}
            onOpenImage={() => setImageModalOpen(true)}
            onAction={handleToolbarAction}
            disabled={showReadOnlyMode}
          />

          <div className="relative overflow-hidden rounded-[28px] border border-white/80 bg-white px-5 py-8 shadow-panel sm:rounded-[34px] sm:px-8 sm:py-10 lg:rounded-[40px] lg:px-14 lg:py-16">
            <div className="pointer-events-none absolute inset-x-10 top-0 h-32 rounded-full bg-gradient-to-r from-accentSoft/70 via-sky-50 to-amber-50 blur-3xl" />
            {showCollaboration && <CollaborationOverlay collaborators={remoteCollaborators} />}

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div className="w-full max-w-4xl">
                <Badge variant="accent" className="mb-4">
                  <FileText className="h-3.5 w-3.5" />
                  {page.id === "draft-page" ? "Новая страница" : "Страница"}
                </Badge>
                {showReadOnlyMode && (
                  <Badge variant="neutral" className="mb-4 ml-3">
                    Режим просмотра версии
                  </Badge>
                )}
                <input
                  value={draftTitle}
                  onChange={(event) => {
                    setDraftTitle(event.target.value);
                    setHasPendingUserChanges(true);
                  }}
                  disabled={showReadOnlyMode}
                  className="w-full border-none bg-transparent font-display text-4xl font-extrabold tracking-tight text-ink outline-none sm:text-5xl xl:text-6xl disabled:cursor-default"
                />
                <div className="mt-5 flex flex-wrap gap-2">
                  {pageMetaItems.map((item) => (
                    <Badge key={item.label} variant="neutral" className="bg-slate-100/90 text-[11px] tracking-[0.18em] text-slate-500">
                      <span className="text-slate-400">{item.label}</span>
                      <span className="text-slate-700">{item.value}</span>
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {!showReadOnlyMode && (
                  <Button variant="danger" iconLeft={<Trash2 className="h-4 w-4" />} onClick={handleDeletePage}>
                    Удалить
                  </Button>
                )}
                <Button variant="secondary" iconLeft={<Save className="h-4 w-4" />} onClick={handleManualSave} disabled={isCreatingPage || showReadOnlyMode}>
                  Сохранить
                </Button>
              </div>
            </div>

            <div className="mt-10 max-w-4xl">
              {derivedPage.body.length === 0 && !editorText && page.id === "draft-page" ? (
                <Card className="border-dashed p-6 sm:p-8" tone="soft">
                  <div className="max-w-2xl">
                    <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Новая страница</div>
                    <div className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">Начните писать и собирайте документ по ходу работы</div>
                    <p className="mt-3 text-base leading-7 text-slate-500">
                      Основной сценарий: пишете текст, вставляете таблицу, добавляете связи на другие страницы. Всё остальное доступно справа.
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button onClick={handleStartWriting}>Начать писать</Button>
                    <Button variant="secondary" onClick={() => setTableModalOpen(true)}>
                      Вставить таблицу
                    </Button>
                    <Button variant="ghost" onClick={handleOpenMentionFlow}>
                      Связать страницу
                    </Button>
                  </div>
                </Card>
              ) : null}

              <EditorSurfaceBoundary title="Не удалось отрисовать документ">
                <Card className="mt-8 p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold text-slate-500">Документ</div>
                    <div className="text-xs text-slate-400">Open-source редактор: slash-меню, горячие клавиши, списки, ссылки и блоки кода</div>
                  </div>
                  <RichTextEditor
                    contentJson={editorDocumentJson}
                    editable={!showReadOnlyMode}
                    placeholder="Начните писать содержание страницы. Используйте / для быстрых блоков."
                    onContentChange={(nextContentJson, nextText) => {
                      const contentChanged = nextContentJson !== editorDocumentJsonRef.current;
                      const textChanged = nextText !== editorTextRef.current;
                      if (!contentChanged && !textChanged) {
                        return;
                      }

                      const isUserEditing = Boolean(richTextEditor?.isFocused);
                      const isProgrammaticAllowed = allowProgrammaticContentUpdateRef.current;
                      if (!isUserEditing && !hasPendingUserChanges && !isProgrammaticAllowed) {
                        // Ignore background/editor-internal mutations that cause visual flicker
                        // and autosave churn when user is not actively editing.
                        return;
                      }

                      if (isProgrammaticAllowed) {
                        allowProgrammaticContentUpdateRef.current = false;
                      }
                      setEditorDocumentJson(nextContentJson);
                      setEditorText(nextText);
                      if (isUserEditing) {
                        setHasPendingUserChanges(true);
                      }
                    }}
                    onEditorReady={setRichTextEditor}
                    onCursorChange={publishCursor}
                    onSaveShortcut={() => void handleManualSave()}
                    onSearchShortcut={() => setGlobalSearchOpen(true)}
                    onOpenImage={() => setImageModalOpen(true)}
                    onOpenTable={() => setTableModalOpen(true)}
                    onOpenMention={handleOpenMentionFlow}
                    onRefreshTableEmbed={(embedId, tableId, title, viewId) => void hydrateTablePreview(embedId, tableId, title, viewId ?? defaultTableViewId)}
                    onUpdateTableCell={handleUpdateTableCell}
                  />
                </Card>
              </EditorSurfaceBoundary>

              {false && <div ref={mentionSectionRef} className="mt-6 rounded-[24px] border border-line bg-slate-50 p-5">
                <MentionPicker
                  broken={mode === "mention-broken"}
                  query={mentionQuery}
                  results={mentionResults}
                  isLoading={mentionLoading}
                  selectedPage={selectedMention}
                  onQueryChange={setMentionQuery}
                  onSelect={handleSelectMention}
                  onOpenPage={handleOpenPage}
                />
              </div>}
            </div>
            {mode === "draft-conflict" && (
              <div className="mt-6 max-w-4xl">
                <DraftConflictCard />
              </div>
            )}
          </div>
        </main>

        <RightSidebar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          comments={derivedPage.comments}
          backlinks={derivedPage.backlinks}
          graph={derivedPage.graph}
          revisions={derivedPage.revisions}
          drafts={savedDrafts}
          commentsState={commentsState}
          backlinksState={backlinksState}
          historyState={revisionState}
          onCreateComment={handleCreateComment}
          isCreatingComment={isCreatingComment}
          onCreateReply={handleCreateReply}
          replyingThreadId={replyingThreadId}
          onPreviewRevision={handlePreviewRevision}
          onRestoreRevision={handleRestoreRevision}
          onOpenBacklink={handleOpenBacklink}
          onOpenGraphPage={handleOpenGraphPage}
          onSaveDraft={handleSaveSnapshotDraft}
          onOpenDraft={handleOpenSnapshotDraft}
          onDeleteDraft={handleDeleteSnapshotDraft}
          previewingRevisionId={previewRevisionId}
          restoringRevisionId={restoringRevisionId}
        />
      </div>

      {showBottomBar && (
        <BottomBar
          title={previewRevisionPage ? "Предпросмотр версии" : "История версий"}
          subtitle={previewRevisionPage ? "Вы просматриваете архивную версию документа." : "Откройте версию справа, чтобы посмотреть или восстановить ее."}
          onRestore={previewRevisionPage && activePreviewRevisionId ? () => void handleRestoreRevision(activePreviewRevisionId) : undefined}
          onClose={() => {
            setPreviewRevisionPage(null);
            setActivePreviewRevisionId(null);
          }}
          restoring={Boolean(restoringRevisionId)}
        />
      )}

      {tableModalOpen && (
        <EditorSurfaceBoundary title="Не удалось открыть выбор таблицы">
          <TablePickerModal
            searchValue={tableSearch}
            onSearchChange={setTableSearch}
            tables={tableSearchResults as TableOption[]}
            selectedId={selectedTable}
            selectedTable={selectedTableDetails}
            selectedPreview={selectedTablePreview}
            views={tableViews}
            selectedViewId={selectedTableViewId}
            onViewChange={setSelectedTableViewId}
            onSelect={setSelectedTable}
            onClose={() => setTableModalOpen(false)}
            onConfirm={handleInsertTable}
            isLoading={tableSearchLoading}
            previewLoading={tablePreviewLoading}
            errorMessage={tableSearchError}
            previewError={tablePreviewError}
          />
        </EditorSurfaceBoundary>
      )}

      {(imageModalOpen || mode === "image-upload" || mode === "image-uploading" || mode === "image-upload-error" || mode === "image-upload-success") && (
        <ImageUploadModal onClose={() => setImageModalOpen(false)} onInsertImage={handleInsertImage} mode={imageModalMode} />
      )}

      {mode === "history-modal" && (
        <CommentHistoryModal onClose={() => void 0} comments={commentHistoryItems} isLoading={commentHistoryLoading} errorMessage={commentHistoryError} />
      )}

      {mode === "comment-access" && (
        <div className="fixed inset-0 z-40 flex items-start justify-end bg-slate-950/10 p-4 sm:p-8">
          <CommentAccessPopover />
        </div>
      )}
    </div>
  );
}
