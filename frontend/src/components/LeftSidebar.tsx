import { Plus, Search } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";
import { InputShell } from "@/components/primitives/InputShell";
import type { PageSummary } from "@/types/wiki";
import { cn } from "@/utils/cn";

function formatSidebarDate(value?: string | null) {
  if (!value) {
    return "Без даты";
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

export function LeftSidebar({
  pages,
  currentPageId,
  searchValue,
  onSearchChange,
  onCreatePage,
  isCreatingPage = false,
}: {
  pages: PageSummary[];
  currentPageId?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCreatePage?: () => void;
  isCreatingPage?: boolean;
}) {
  return (
    <Card className="sticky top-[140px] mr-6 hidden w-[260px] shrink-0 self-start p-4 2xl:block" tone="panel">
      <div className="mb-5 px-3">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Пространство</div>
        <div className="mt-2 text-sm text-slate-500">Страницы, поиск и быстрый переход по базе знаний.</div>
      </div>

      <div className="mt-6 px-3">
        <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">Страницы</div>
      </div>

      <div className="mt-3">
        <InputShell icon={<Search className="h-4 w-4 text-slate-400" />}>
          <input
            value={searchValue}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Фильтр по страницам..."
            className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />
        </InputShell>
      </div>

      <div className="mt-3 space-y-1">
        {pages.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-500">Список страниц появится после загрузки данных.</div>
        ) : (
          pages.slice(0, 8).map((page) => (
            <NavLink
              key={page.id}
              to={`/editor/${page.id}`}
              className={({ isActive }) =>
                cn(
                  "block rounded-2xl px-3 py-3 text-sm transition",
                  isActive || page.id === currentPageId ? "bg-white text-ink shadow-sm" : "text-slate-600 hover:bg-slate-50",
                )
              }
            >
              <div className="font-medium">{page.title}</div>
              <div className="mt-1 text-xs text-slate-400">{formatSidebarDate(page.updatedAt)}</div>
            </NavLink>
          ))
        )}
      </div>

      <Button
        type="button"
        variant="ghost"
        className="mt-6 flex w-full justify-center border border-dashed border-accent/30 bg-accentSoft/60 text-accent hover:bg-accentSoft"
        iconLeft={<Plus className="h-4 w-4" />}
        onClick={onCreatePage}
        disabled={isCreatingPage}
      >
        {isCreatingPage ? "Создаём..." : "Создать страницу"}
      </Button>

    </Card>
  );
}
