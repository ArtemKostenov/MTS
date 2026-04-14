import { ExternalLink, FileText, LoaderCircle, Search, Unlink2 } from "lucide-react";
import { Badge } from "@/components/primitives/Badge";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import { InputShell } from "@/components/primitives/InputShell";
import { SectionTitle } from "@/components/primitives/SectionTitle";
import type { PageSummary } from "@/types/wiki";

export function MentionPicker({
  broken = false,
  query,
  results,
  isLoading,
  selectedPage,
  onQueryChange,
  onSelect,
  onOpenPage,
}: {
  broken?: boolean;
  query: string;
  results: PageSummary[];
  isLoading: boolean;
  selectedPage: PageSummary | null;
  onQueryChange: (value: string) => void;
  onSelect: (page: PageSummary) => void;
  onOpenPage?: (page: PageSummary) => void;
}) {
  return (
    <Card className="p-4">
      <SectionTitle eyebrow="Ссылка на страницу" title="Связать документ с другой страницей" icon={<Search className="h-4 w-4 text-accent" />} />

      <div className="mt-3">
        <InputShell icon={<Search className="h-4 w-4 text-slate-400" />}>
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Поиск страницы..."
            className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />
        </InputShell>
      </div>

      <div className="mt-3 space-y-1">
        {isLoading ? (
          <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">
            <LoaderCircle className="mr-2 inline h-4 w-4 animate-spin text-accent" />
            Ищем страницы в backend...
          </div>
        ) : results.length > 0 ? (
          results.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-2xl px-3 py-2 transition hover:bg-slate-50">
              <button type="button" onClick={() => onSelect(item)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <div className="rounded-xl bg-accentSoft p-2 text-accent">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-ink">{item.title}</div>
                  <div className="truncate text-xs text-slate-400">{item.updatedAt || item.slug}</div>
                </div>
              </button>
              {onOpenPage && (
                <Button size="sm" variant="ghost" onClick={() => onOpenPage(item)} iconLeft={<ExternalLink className="h-4 w-4" />}>
                  Открыть
                </Button>
              )}
            </div>
          ))
        ) : (
          <div className="rounded-2xl bg-slate-50 px-4 py-4 text-sm text-slate-500">Введите запрос, чтобы получить список страниц текущего пространства.</div>
        )}
      </div>

      <div className="mt-4">
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Вставленный mention-chip</div>
        {!broken ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent" className="py-2 text-sm normal-case tracking-normal">
                <FileText className="h-4 w-4" />
                {selectedPage?.title || "Страница пока не выбрана"}
              </Badge>
              {selectedPage && onOpenPage && (
                <Button size="sm" variant="secondary" onClick={() => onOpenPage(selectedPage)} iconLeft={<ExternalLink className="h-4 w-4" />}>
                  Перейти
                </Button>
              )}
            </div>

            {selectedPage ? (
              <Card className="rounded-[24px] border border-accent/10 bg-accentSoft/40 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-ink">{selectedPage.title}</div>
                    <div className="mt-1 text-xs text-slate-500">{selectedPage.slug}</div>
                  </div>
                  <Badge variant="success" className="text-[10px] tracking-[0.16em]">
                    Backlink
                  </Badge>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white/80 px-3 py-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Последнее обновление</div>
                    <div className="mt-1 text-sm text-slate-700">{selectedPage.updatedAt || "Только что"}</div>
                  </div>
                  <div className="rounded-2xl bg-white/80 px-3 py-2">
                    <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">После вставки</div>
                    <div className="mt-1 text-sm text-slate-700">Страница получит backlink и будет участвовать в навигации knowledge space.</div>
                  </div>
                </div>
              </Card>
            ) : null}
          </div>
        ) : (
          <Badge variant="danger" className="py-2 text-sm normal-case tracking-normal">
            <Unlink2 className="h-4 w-4" />
            Страница удалена
          </Badge>
        )}
      </div>
    </Card>
  );
}
