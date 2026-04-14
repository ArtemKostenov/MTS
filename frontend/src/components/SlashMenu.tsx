import { FileText, Heading1, Heading2, Heading3, Image, Link2, List, PanelTop, Rows3, Table2 } from "lucide-react";

const items = [
  { icon: FileText, title: "Текст", desc: "Просто начните писать" },
  { icon: Heading1, title: "Заголовок 1", desc: "Большой заголовок раздела" },
  { icon: Heading2, title: "Заголовок 2", desc: "Второй уровень иерархии" },
  { icon: Heading3, title: "Заголовок 3", desc: "Компактный подзаголовок" },
  { icon: Table2, title: "Таблица MWS", desc: "Встроить данные из MWS Tables" },
  { icon: Image, title: "Изображение", desc: "Загрузить или вставить ссылку" },
  { icon: Link2, title: "Ссылка на страницу", desc: "Связать документ с другой страницей" },
  { icon: List, title: "Checklist", desc: "Список задач внутри документа" },
  { icon: PanelTop, title: "Callout", desc: "Выделить важный блок" },
  { icon: Rows3, title: "Разделитель", desc: "Разбить страницу на секции" },
];

export function SlashMenu() {
  return (
    <div className="w-80 rounded-3xl border border-white/80 bg-white/95 p-3 shadow-panel backdrop-blur">
      <div className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Быстрые блоки</div>
      <div className="space-y-1">
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              className={`flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition ${
                index === 0 ? "bg-accentSoft" : "hover:bg-slate-50"
              }`}
            >
              <div className="mt-0.5 rounded-xl bg-white p-2 text-accent shadow-sm">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-ink">{item.title}</div>
                <div className="mt-1 text-xs text-slate-500">{item.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
