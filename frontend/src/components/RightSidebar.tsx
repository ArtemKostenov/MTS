import { History, Link2, LoaderCircle, MessageSquareText } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EmptyStateCard } from "@/components/EmptyStateCard";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import type { Backlink, CommentThread, EditorDraft, PageGraph, Revision, SidebarTab } from "@/types/wiki";
import { cn } from "@/utils/cn";

const tabs = [
  { id: "comments", label: "Комментарии", icon: MessageSquareText },
  { id: "backlinks", label: "Обратные ссылки", icon: Link2 },
  { id: "history", label: "История", icon: History },
] as const;

type PanelState = "ready" | "loading" | "error" | "unsupported";

export function RightSidebar({
  activeTab,
  onTabChange,
  comments,
  backlinks,
  graph,
  revisions,
  drafts,
  commentsState = "ready",
  backlinksState = "ready",
  historyState = "ready",
  onCreateComment,
  isCreatingComment = false,
  onCreateReply,
  replyingThreadId,
  onPreviewRevision,
  onRestoreRevision,
  onOpenBacklink,
  onOpenGraphPage,
  previewingRevisionId,
  restoringRevisionId,
  onSaveDraft,
  onOpenDraft,
  onDeleteDraft,
}: {
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  comments: CommentThread[];
  backlinks: Backlink[];
  graph: PageGraph;
  revisions: Revision[];
  drafts: EditorDraft[];
  commentsState?: PanelState;
  backlinksState?: PanelState;
  historyState?: PanelState;
  onCreateComment?: (content: string) => void;
  isCreatingComment?: boolean;
  onCreateReply?: (commentId: string, content: string) => void;
  replyingThreadId?: string | null;
  onPreviewRevision?: (revisionId: string) => void;
  onRestoreRevision?: (revisionId: string) => void;
  onOpenBacklink?: (backlinkId: string) => void;
  onOpenGraphPage?: (pageId: string) => void;
  previewingRevisionId?: string | null;
  restoringRevisionId?: string | null;
  onSaveDraft?: () => void;
  onOpenDraft?: (draftId: string) => void;
  onDeleteDraft?: (draftId: string) => void;
}) {
  const [draftComment, setDraftComment] = useState("");
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  return (
    <aside className="w-full shrink-0 border-t border-white/80 bg-panel/80 px-4 py-6 backdrop-blur xl:sticky xl:top-[88px] xl:h-[calc(100vh-88px)] xl:w-[340px] xl:overflow-y-auto xl:border-l xl:border-t-0 xl:px-5 xl:py-8">
      <div className="mb-6">
        <div className="text-2xl font-bold text-ink">Контекст</div>
        <div className="mt-1 text-sm text-slate-500">Комментарии, связи и история страницы</div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 xl:grid-cols-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition",
                activeTab === tab.id ? "bg-white text-accent shadow-sm" : "text-slate-600 hover:bg-white/70",
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-3">
        {activeTab === "comments" && (
          <CommentsPanel
            comments={comments}
            state={commentsState}
            draftComment={draftComment}
            isCreatingComment={isCreatingComment}
            onDraftChange={setDraftComment}
            onCreateComment={() => {
              if (!draftComment.trim() || !onCreateComment) {
                return;
              }
              onCreateComment(draftComment.trim());
              setDraftComment("");
            }}
            replyDrafts={replyDrafts}
            openReplyId={openReplyId}
            replyingThreadId={replyingThreadId}
            onReplyDraftChange={(commentId, value) =>
              setReplyDrafts((current) => ({
                ...current,
                [commentId]: value,
              }))
            }
            onOpenReply={(commentId) => setOpenReplyId((current) => (current === commentId ? null : commentId))}
            onCreateReply={(commentId) => {
              const replyText = replyDrafts[commentId]?.trim();
              if (!replyText || !onCreateReply) {
                return;
              }
              onCreateReply(commentId, replyText);
              setReplyDrafts((current) => ({
                ...current,
                [commentId]: "",
              }));
              setOpenReplyId(null);
            }}
          />
        )}
        {activeTab === "backlinks" && (
          <BacklinksPanel backlinks={backlinks} graph={graph} state={backlinksState} onOpenBacklink={onOpenBacklink} onOpenGraphPage={onOpenGraphPage} />
        )}
        {activeTab === "history" && (
          <HistoryPanel
            revisions={revisions}
            drafts={drafts}
            state={historyState}
            onPreviewRevision={onPreviewRevision}
            onRestoreRevision={onRestoreRevision}
            previewingRevisionId={previewingRevisionId}
            restoringRevisionId={restoringRevisionId}
            onSaveDraft={onSaveDraft}
            onOpenDraft={onOpenDraft}
            onDeleteDraft={onDeleteDraft}
          />
        )}
      </div>
    </aside>
  );
}

function CommentsPanel({
  comments,
  state,
  draftComment,
  isCreatingComment,
  onDraftChange,
  onCreateComment,
  replyDrafts,
  openReplyId,
  replyingThreadId,
  onReplyDraftChange,
  onOpenReply,
  onCreateReply,
}: {
  comments: CommentThread[];
  state: PanelState;
  draftComment: string;
  isCreatingComment: boolean;
  onDraftChange: (value: string) => void;
  onCreateComment: () => void;
  replyDrafts: Record<string, string>;
  openReplyId: string | null;
  replyingThreadId?: string | null;
  onReplyDraftChange: (commentId: string, value: string) => void;
  onOpenReply: (commentId: string) => void;
  onCreateReply: (commentId: string) => void;
}) {
  if (state === "loading") {
    return [...Array(3)].map((_, index) => (
      <Card key={index} className="p-4">
        <div className="h-5 w-32 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-4 space-y-2">
          <div className="h-4 animate-pulse rounded-full bg-slate-100" />
          <div className="h-4 animate-pulse rounded-full bg-slate-100" />
          <div className="h-4 w-2/3 animate-pulse rounded-full bg-slate-100" />
        </div>
      </Card>
    ));
  }

  if (state === "error") {
    return <EmptyStateCard title="Не удалось загрузить комментарии" description="Попробуйте повторить запрос позже или проверьте соединение с backend." />;
  }

  if (state === "unsupported") {
    return <EmptyStateCard title="API комментариев еще не реализован" description="Как только comments endpoint появится, список подтянется автоматически." />;
  }

  return (
    <>
      <Card className="p-4">
        <div className="text-sm font-semibold text-ink">Новый комментарий</div>
        <textarea
          value={draftComment}
          onChange={(event) => onDraftChange(event.target.value)}
          placeholder="Добавьте комментарий к текущей странице…"
          className="mt-3 min-h-[120px] w-full rounded-2xl border border-line bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-700 outline-none transition focus:border-accent focus:bg-white"
        />
        <Button className="mt-3 w-full" onClick={onCreateComment} disabled={isCreatingComment || !draftComment.trim()}>
          {isCreatingComment ? "Отправляем…" : "Создать комментарий"}
        </Button>
      </Card>

      {comments.length === 0 ? (
        <EmptyStateCard title="Комментариев пока нет" description="Оставьте первый отзыв к этому фрагменту текста или к встроенной таблице." />
      ) : (
        comments.map((comment) => (
          <Card key={comment.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-ink">{comment.author}</div>
              <div className="text-xs text-slate-400">{comment.time}</div>
            </div>
            {comment.selection && <div className="mt-3 rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-500">{comment.selection}</div>}
            <p className="mt-3 text-sm leading-6 text-slate-600">{comment.body}</p>

            {comment.replies?.map((reply) => (
              <div key={reply.id} className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-600">
                <span className="font-semibold text-ink">{reply.author}: </span>
                {reply.body}
              </div>
            ))}

            {openReplyId === comment.id && (
              <div className="mt-3 rounded-2xl border border-line bg-slate-50 p-3">
                <textarea
                  value={replyDrafts[comment.id] ?? ""}
                  onChange={(event) => onReplyDraftChange(comment.id, event.target.value)}
                  placeholder="Ответить в тред…"
                  className="min-h-[88px] w-full rounded-2xl border border-white bg-white px-4 py-3 text-sm leading-6 text-slate-700 outline-none transition focus:border-accent"
                />
                <div className="mt-3 flex gap-2">
                  <Button size="sm" onClick={() => onCreateReply(comment.id)} disabled={replyingThreadId === comment.id || !(replyDrafts[comment.id] ?? "").trim()}>
                    {replyingThreadId === comment.id ? "Отправляем…" : "Отправить ответ"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => onOpenReply(comment.id)}>
                    Скрыть
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => onOpenReply(comment.id)}>
                {openReplyId === comment.id ? "Скрыть ответ" : "Ответить"}
              </Button>
            </div>
          </Card>
        ))
      )}
    </>
  );
}

function BacklinksPanel({
  backlinks,
  graph,
  state,
  onOpenBacklink,
  onOpenGraphPage,
}: {
  backlinks: Backlink[];
  graph: PageGraph;
  state: PanelState;
  onOpenBacklink?: (backlinkId: string) => void;
  onOpenGraphPage?: (pageId: string) => void;
}) {
  const graphNodes = graph.nodes ?? [];
  const graphEdges = graph.edges ?? [];
  const outgoingLinks = useMemo(() => {
    const current = graphNodes.find((node) => node.current);
    if (!current) {
      return [];
    }
    const titleById = new Map(graphNodes.map((node) => [node.id, node.title]));
    const seen = new Set<string>();
    const links: Array<{ targetId: string; title: string; anchorText?: string }> = [];
    for (const edge of graphEdges) {
      if (edge.sourceId !== current.id) {
        continue;
      }
      if (seen.has(edge.targetId)) {
        continue;
      }
      seen.add(edge.targetId);
      links.push({
        targetId: edge.targetId,
        title: titleById.get(edge.targetId) ?? "Страница",
        anchorText: edge.anchorText,
      });
    }
    return links;
  }, [graphEdges, graphNodes]);

  if (state === "loading") {
    return [...Array(3)].map((_, index) => (
      <Card key={index} className="p-4">
        <div className="h-5 w-40 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-4 space-y-2">
          <div className="h-4 animate-pulse rounded-full bg-slate-100" />
          <div className="h-4 w-2/3 animate-pulse rounded-full bg-slate-100" />
        </div>
      </Card>
    ));
  }

  if (state === "error") {
    return <EmptyStateCard title="Связи не загрузились" description="Не удалось получить обратные ссылки. Повторите попытку после восстановления соединения." />;
  }

  const visibleNodes = graphNodes.slice(0, 12);
  const currentNode = visibleNodes.find((node) => node.current) ?? visibleNodes[0];
  const centerIndex = currentNode ? visibleNodes.findIndex((node) => node.id === currentNode.id) : -1;
  const orderedNodes =
    centerIndex > 0 ? [visibleNodes[centerIndex], ...visibleNodes.slice(0, centerIndex), ...visibleNodes.slice(centerIndex + 1)] : visibleNodes;

  const layoutNodes = orderedNodes.map((node, index) => {
    if (index === 0) {
      return { ...node, x: 50, y: 50 };
    }
    const angle = ((index - 1) / Math.max(orderedNodes.length - 1, 1)) * Math.PI * 2 - Math.PI / 2;
    return {
      ...node,
      x: 50 + 36 * Math.cos(angle),
      y: 50 + 36 * Math.sin(angle),
    };
  });

  const nodeMap = new Map(layoutNodes.map((node) => [node.id, node]));
  const visibleEdges = graphEdges.filter((edge) => nodeMap.has(edge.sourceId) && nodeMap.has(edge.targetId));

  return (
    <>
      <Card className="p-4">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Из этой страницы</div>
        <div className="mt-1 text-sm font-semibold text-ink">Куда ведут ссылки из текста</div>
        {outgoingLinks.length === 0 ? (
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Пока нет зафиксированных исходящих связей. Добавьте упоминание другой страницы в редакторе — после сохранения она появится здесь и в графе.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {outgoingLinks.map((link) => (
              <li key={link.targetId}>
                <button
                  type="button"
                  onClick={() => onOpenGraphPage?.(link.targetId)}
                  className="w-full rounded-xl bg-slate-50 px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100"
                >
                  <span className="font-medium text-ink">{link.title}</span>
                  {link.anchorText ? <span className="mt-1 block text-xs text-slate-400">Как в тексте: «{link.anchorText}»</span> : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {layoutNodes.length > 0 ? (
        <Card className="p-4">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">Граф связей</div>
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-white p-3">
            <svg viewBox="0 0 100 100" className="h-56 w-full">
              {visibleEdges.map((edge) => {
                const source = nodeMap.get(edge.sourceId);
                const target = nodeMap.get(edge.targetId);
                if (!source || !target) {
                  return null;
                }
                return <line key={`${edge.sourceId}-${edge.targetId}`} x1={source.x} y1={source.y} x2={target.x} y2={target.y} stroke="#CBD5E1" strokeWidth="0.9" />;
              })}
              {layoutNodes.map((node) => (
                <g key={node.id}>
                  <circle cx={node.x} cy={node.y} r={node.current ? 5.3 : 4.2} fill={node.current ? "#5F25E0" : "#94A3B8"} />
                  <text x={node.x} y={node.y + (node.current ? 10.5 : 9.5)} textAnchor="middle" fontSize="3.2" fill="#475569">
                    {node.title.slice(0, 18)}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="mt-3 space-y-2">
            {layoutNodes.slice(0, 6).map((node) => (
              <button
                key={node.id}
                type="button"
                onClick={() => onOpenGraphPage?.(node.id)}
                className={cn(
                  "w-full rounded-xl px-3 py-2 text-left text-sm transition",
                  node.current ? "bg-accentSoft text-accent" : "bg-slate-50 text-slate-600 hover:bg-slate-100",
                )}
              >
                {node.title}
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="p-4">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">На эту страницу</div>
        <div className="mt-1 text-sm font-semibold text-ink">Обратные ссылки (backlinks)</div>
        <div className="mt-3 space-y-3">
          {backlinks.length === 0 ? (
            <EmptyStateCard
              title="Пока нет обратных ссылок"
              description="Это нормально, если ни одна другая страница ещё не ссылается сюда. Откройте другой документ и вставьте упоминание этой страницы (через «/» или [[Название]]) — после сохранения она появится в этом списке."
            />
          ) : (
            backlinks.map((backlink) => (
              <Card key={backlink.id} className="p-4">
                <button type="button" onClick={() => onOpenBacklink?.(backlink.id)} className="w-full text-left">
                  <div className="text-sm font-semibold text-ink">{backlink.title}</div>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{backlink.snippet}</p>
                  <div className="mt-3 text-xs text-slate-400">{backlink.time}</div>
                </button>
              </Card>
            ))
          )}
        </div>
      </Card>
    </>
  );
}

function HistoryPanel({
  revisions,
  drafts,
  state,
  onPreviewRevision,
  onRestoreRevision,
  previewingRevisionId,
  restoringRevisionId,
  onSaveDraft,
  onOpenDraft,
  onDeleteDraft,
}: {
  revisions: Revision[];
  drafts: EditorDraft[];
  state: PanelState;
  onPreviewRevision?: (revisionId: string) => void;
  onRestoreRevision?: (revisionId: string) => void;
  previewingRevisionId?: string | null;
  restoringRevisionId?: string | null;
  onSaveDraft?: () => void;
  onOpenDraft?: (draftId: string) => void;
  onDeleteDraft?: (draftId: string) => void;
}) {
  const revisionsPerPage = 5;
  const [revisionPage, setRevisionPage] = useState(1);

  const totalRevisionPages = Math.max(1, Math.ceil(revisions.length / revisionsPerPage));
  const clampedRevisionPage = Math.min(revisionPage, totalRevisionPages);
  const startIndex = (clampedRevisionPage - 1) * revisionsPerPage;
  const pagedRevisions = revisions.slice(startIndex, startIndex + revisionsPerPage);

  useEffect(() => {
    setRevisionPage((current) => Math.min(current, totalRevisionPages));
  }, [totalRevisionPages]);

  if (state === "loading") {
    return [...Array(3)].map((_, index) => (
      <Card key={index} className="p-4">
        <div className="h-5 w-28 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-4 h-4 w-32 animate-pulse rounded-full bg-slate-100" />
        <div className="mt-2 h-4 w-20 animate-pulse rounded-full bg-slate-100" />
      </Card>
    ));
  }

  if (state === "error") {
    return <EmptyStateCard title="Не удалось загрузить историю версий" description="Проверьте соединение с backend и повторите запрос позже." />;
  }

  if (state === "unsupported") {
    return <EmptyStateCard title="API ревизий еще не реализован" description="Как только endpoint появится, история начнет заполняться автоматически." />;
  }

  const visibleDrafts = drafts.slice(0, 8);

  return (
    <>
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-ink">Отдельные черновики</div>
            <div className="mt-1 text-xs text-slate-500">Снимки страницы для быстрых итераций перед публикацией.</div>
          </div>
          <Button size="sm" onClick={onSaveDraft}>
            Сохранить черновик
          </Button>
        </div>
      </Card>
      {visibleDrafts.length === 0 ? (
        <Card className="p-4 text-sm text-slate-500">Черновиков пока нет. Сохраните первый снимок текущего состояния страницы.</Card>
      ) : (
        visibleDrafts.map((draft) => (
          <Card key={draft.id} className="p-4">
            <div className="text-sm font-semibold text-ink">{draft.label}</div>
            <div className="mt-1 text-xs text-slate-400">{draft.titleSnapshot}</div>
            <div className="mt-1 text-xs text-slate-400">{draft.savedAt}</div>
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => onOpenDraft?.(draft.id)}>
                Открыть
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onDeleteDraft?.(draft.id)}>
                Удалить
              </Button>
            </div>
          </Card>
        ))
      )}
      {revisions.length === 0 ? (
        <EmptyStateCard title="История пока недоступна" description="Версии страницы появятся после первого успешного сохранения и записи revision API." />
      ) : null}
      {pagedRevisions.map((revision) => (
        <Card key={revision.id} className={cn("border p-4", revision.current ? "border-accent" : "border-transparent bg-white/60")}>
          <div className="text-sm font-semibold text-ink">{revision.label}</div>
          <div className="mt-2 text-sm text-slate-500">{revision.time}</div>
          <div className="mt-1 text-xs text-slate-400">{revision.author}</div>
          <div className="mt-4 flex gap-2">
            {onPreviewRevision && (
              <Button size="sm" variant="secondary" onClick={() => onPreviewRevision(revision.id)} disabled={previewingRevisionId === revision.id}>
                {previewingRevisionId === revision.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Предпросмотр"}
              </Button>
            )}
            {onRestoreRevision && (
              <Button size="sm" onClick={() => onRestoreRevision(revision.id)} disabled={restoringRevisionId === revision.id}>
                {restoringRevisionId === revision.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Восстановить"}
              </Button>
            )}
          </div>
        </Card>
      ))}
      {revisions.length > revisionsPerPage ? (
        <Card className="p-4">
          <div className="mb-3 text-xs text-slate-500">
            Страница {clampedRevisionPage} из {totalRevisionPages} (всего версий: {revisions.length})
          </div>
          <div className="flex items-center justify-between gap-2">
            <Button size="sm" variant="secondary" onClick={() => setRevisionPage((current) => Math.max(1, current - 1))} disabled={clampedRevisionPage <= 1}>
              Назад
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRevisionPage((current) => Math.min(totalRevisionPages, current + 1))}
              disabled={clampedRevisionPage >= totalRevisionPages}
            >
              Далее
            </Button>
          </div>
        </Card>
      ) : null}
    </>
  );
}
