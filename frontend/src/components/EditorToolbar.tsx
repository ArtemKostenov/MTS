import {
  AlignLeft,
  Bold,
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquareQuote,
} from "lucide-react";

const tools = [
  { icon: Heading1, label: "Заголовок 1", action: "h1" },
  { icon: Heading2, label: "Заголовок 2", action: "h2" },
  { icon: Heading3, label: "Заголовок 3", action: "h3" },
  { icon: AlignLeft, label: "Абзац", action: "paragraph" },
  { icon: List, label: "Маркированный список", action: "bullet" },
  { icon: ListOrdered, label: "Нумерованный список", action: "ordered" },
  { icon: CheckSquare, label: "Список задач", action: "checklist" },
  { icon: Bold, label: "Жирный", action: "bold" },
  { icon: Italic, label: "Курсив", action: "italic" },
  { icon: Link2, label: "Ссылка", action: "link" },
  { icon: Code2, label: "Код", action: "code" },
  { icon: MessageSquareQuote, label: "Цитата", action: "quote" },
  { icon: ImagePlus, label: "Изображение", action: "image" },
];

export function EditorToolbar({
  onOpenTable,
  onOpenImage,
  onAction,
  disabled = false,
}: {
  onOpenTable: () => void;
  onOpenImage: () => void;
  onAction?: (action: string) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className={`sticky top-3 z-20 mx-auto mb-4 flex w-full max-w-5xl items-center gap-2 overflow-x-auto rounded-2xl border border-white/70 bg-white/90 px-3 py-3 shadow-panel backdrop-blur scrollbar-thin sm:top-4 sm:mb-6 ${
        disabled ? "pointer-events-none opacity-50" : ""
      }`}
    >
      {tools.map((tool) => {
        const Icon = tool.icon;
        return (
          <button
            key={tool.label}
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              if (tool.action === "image") {
                onOpenImage();
                return;
              }
              onAction?.(tool.action);
            }}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-accentSoft hover:text-accent"
            title={tool.label}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
      <div className="mx-2 h-6 w-px bg-line" />
      <button
        type="button"
        onClick={onOpenTable}
        className="rounded-xl bg-accentSoft px-3 py-2 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white sm:px-4"
      >
        Вставить таблицу
      </button>
      <button
        type="button"
        onClick={onOpenImage}
        className="rounded-xl border border-line px-3 py-2 text-sm font-semibold text-slate-600 transition hover:border-accent hover:text-accent sm:px-4"
      >
        Загрузить изображение
      </button>
    </div>
  );
}
