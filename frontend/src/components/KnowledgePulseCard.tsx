import { Activity, FileSymlink, MessageSquareMore, TableProperties, UsersRound } from "lucide-react";
import { Card } from "@/components/primitives/Card";

export function KnowledgePulseCard({
  commentsCount,
  backlinksCount,
  revisionsCount,
  tableRowsCount,
  collaboratorsCount,
}: {
  commentsCount: number;
  backlinksCount: number;
  revisionsCount: number;
  tableRowsCount: number;
  collaboratorsCount: number;
}) {
  const items = [
    { label: "Комментарии", value: commentsCount, icon: MessageSquareMore },
    { label: "Backlinks", value: backlinksCount, icon: FileSymlink },
    { label: "Версии", value: revisionsCount, icon: Activity },
    { label: "Строк в таблице", value: tableRowsCount, icon: TableProperties },
    { label: "Участники", value: collaboratorsCount, icon: UsersRound },
  ];

  return (
    <Card className="overflow-hidden p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Пульс страницы</div>
          <div className="mt-2 text-lg font-semibold text-ink">Живые сигналы knowledge space</div>
        </div>
        <div className="rounded-2xl bg-accentSoft px-3 py-2 text-xs font-semibold text-accent">Live</div>
      </div>

      <div className="mt-5 grid gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white p-2 text-accent shadow-sm">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="text-sm text-slate-600">{item.label}</div>
              </div>
              <div className="text-base font-semibold text-ink">{item.value}</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
