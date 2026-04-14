import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import TaskItem from "@tiptap/extension-task-item";
import TaskList from "@tiptap/extension-task-list";
import { Heading1, Heading2, Heading3, ImagePlus, Link2, List, ListOrdered, MessageSquareQuote, Search, SquareCode } from "lucide-react";
import { PageMentionExtension } from "@/components/editor/PageMentionExtension";
import { TableEmbedExtension } from "@/components/editor/TableEmbedExtension";

interface RichTextEditorProps {
  contentJson: string;
  editable?: boolean;
  placeholder?: string;
  onContentChange: (contentJson: string, plainText: string) => void;
  onEditorReady?: (editor: Editor | null) => void;
  onCursorChange?: (position: number) => void;
  onSaveShortcut?: () => void;
  onSearchShortcut?: () => void;
  onOpenImage?: () => void;
  onOpenTable?: () => void;
  onOpenMention?: () => void;
  onRefreshTableEmbed?: (embedId: string, tableId: string, title: string, viewId?: string | null) => void;
  onUpdateTableCell?: (embedId: string, tableId: string, recordId: string, columnName: string, value: string, title: string, viewId?: string | null) => void;
}

interface SlashState {
  open: boolean;
  query: string;
  from: number;
  to: number;
  top: number;
  left: number;
}

interface SlashAction {
  id: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  run: (editor: Editor) => void;
}

function createEmptyDoc() {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [],
      },
    ],
  };
}

function parseEditorContent(contentJson: string) {
  if (!contentJson) {
    return createEmptyDoc();
  }

  try {
    return JSON.parse(contentJson);
  } catch {
    return createEmptyDoc();
  }
}

function createClosedSlashState(): SlashState {
  return {
    open: false,
    query: "",
    from: 0,
    to: 0,
    top: 0,
    left: 0,
  };
}

export function RichTextEditor({
  contentJson,
  editable = true,
  placeholder = "Начните писать содержание страницы.",
  onContentChange,
  onEditorReady,
  onCursorChange,
  onSaveShortcut,
  onSearchShortcut,
  onOpenImage,
  onOpenTable,
  onOpenMention,
  onRefreshTableEmbed,
  onUpdateTableCell,
}: RichTextEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [slashState, setSlashState] = useState<SlashState>(createClosedSlashState);
  const onContentChangeRef = useRef(onContentChange);
  const onCursorChangeRef = useRef(onCursorChange);
  const onSaveShortcutRef = useRef(onSaveShortcut);
  const onSearchShortcutRef = useRef(onSearchShortcut);
  const onOpenImageRef = useRef(onOpenImage);
  const onOpenTableRef = useRef(onOpenTable);
  const onOpenMentionRef = useRef(onOpenMention);
  const onRefreshTableEmbedRef = useRef(onRefreshTableEmbed);
  const onUpdateTableCellRef = useRef(onUpdateTableCell);
  const editorRef = useRef<Editor | null>(null);
  /** Совпадает с последним JSON, отданным редактором в onUpdate, или последним применённым из props — чтобы подтягивать внешние (WS) правки без ложного «уже совпадает» из-за порядка ключей в getJSON(). */
  const lastSerializedFromEditorRef = useRef<string | null>(null);

  useEffect(() => {
    onContentChangeRef.current = onContentChange;
    onCursorChangeRef.current = onCursorChange;
    onSaveShortcutRef.current = onSaveShortcut;
    onSearchShortcutRef.current = onSearchShortcut;
    onOpenImageRef.current = onOpenImage;
    onOpenTableRef.current = onOpenTable;
    onOpenMentionRef.current = onOpenMention;
    onRefreshTableEmbedRef.current = onRefreshTableEmbed;
    onUpdateTableCellRef.current = onUpdateTableCell;
  }, [onContentChange, onCursorChange, onOpenImage, onOpenMention, onOpenTable, onRefreshTableEmbed, onSaveShortcut, onSearchShortcut, onUpdateTableCell]);

  const editor = useEditor(
    {
      immediatelyRender: false,
      extensions: [
        StarterKit.configure({
          link: false,
        }),
        Link.configure({
          openOnClick: false,
          autolink: true,
          protocols: ["http", "https"],
        }),
        Placeholder.configure({
          placeholder,
        }),
        Image.configure({
          inline: false,
          allowBase64: true,
        }),
        TaskList,
        TaskItem.configure({
          nested: true,
        }),
        PageMentionExtension,
        TableEmbedExtension.configure({
          onRefreshTable: (embedId: string, tableId: string, title: string, viewId?: string | null) =>
            onRefreshTableEmbedRef.current?.(embedId, tableId, title, viewId),
          onUpdateCell: (embedId: string, tableId: string, recordId: string, columnName: string, value: string, title: string, viewId?: string | null) =>
            onUpdateTableCellRef.current?.(embedId, tableId, recordId, columnName, value, title, viewId),
        }),
      ],
      content: parseEditorContent(contentJson),
      editable,
      editorProps: {
        attributes: {
          class:
            "min-h-[520px] rounded-[24px] border border-line bg-slate-50 px-5 py-4 text-base leading-8 text-slate-700 outline-none transition focus-within:border-accent focus-within:bg-white",
        },
        handleKeyDown: (_view, event) => {
          const editorInstance = editorRef.current;
          const isModifier = event.metaKey || event.ctrlKey;
          const key = event.key.toLowerCase();

          if (isModifier && key === "s") {
            event.preventDefault();
            onSaveShortcutRef.current?.();
            return true;
          }

          if (isModifier && key === "k") {
            event.preventDefault();
            onSearchShortcutRef.current?.();
            return true;
          }

          if (isModifier && key === "b") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleBold().run();
            return true;
          }

          if (isModifier && key === "i") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleItalic().run();
            return true;
          }

          if (isModifier && event.shiftKey && key === "8") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleBulletList().run();
            return true;
          }

          if (isModifier && event.shiftKey && key === "7") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleOrderedList().run();
            return true;
          }

          if (isModifier && event.shiftKey && key === "9") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleTaskList().run();
            return true;
          }

          if (isModifier && event.altKey && key === "q") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleBlockquote().run();
            return true;
          }

          if (isModifier && event.altKey && key === "e") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleCodeBlock().run();
            return true;
          }

          if (isModifier && event.altKey && key === "l") {
            event.preventDefault();
            const instance = editorInstance?.chain().focus().extendMarkRange("link");
            if (!instance) {
              return true;
            }
            instance.setLink({ href: "https://example.com" }).run();
            if (editorInstance?.state.selection.empty) {
              editorInstance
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
            return true;
          }

          if (isModifier && event.altKey && key === "p") {
            event.preventDefault();
            editorInstance?.chain().focus().setParagraph().run();
            return true;
          }

          if (isModifier && event.altKey && key === "1") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleHeading({ level: 1 }).run();
            return true;
          }

          if (isModifier && event.altKey && key === "2") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleHeading({ level: 2 }).run();
            return true;
          }

          if (isModifier && event.altKey && key === "3") {
            event.preventDefault();
            editorInstance?.chain().focus().toggleHeading({ level: 3 }).run();
            return true;
          }

          return false;
        },
      },
      onUpdate: ({ editor: nextEditor }) => {
        const serialized = JSON.stringify(nextEditor.getJSON());
        lastSerializedFromEditorRef.current = serialized;
        onContentChangeRef.current(serialized, nextEditor.getText({ blockSeparator: "\n\n" }));
        onCursorChangeRef.current?.(nextEditor.state.selection.from);
      },
      onSelectionUpdate: ({ editor: nextEditor }) => {
        onCursorChangeRef.current?.(nextEditor.state.selection.from);
      },
    },
    [editable, placeholder],
  );

  const slashActions = useMemo<SlashAction[]>(
    () => [
      {
        id: "text",
        title: "Текст",
        description: "Обычный абзац",
        icon: Search,
        run: (instance) => instance.chain().focus().setParagraph().run(),
      },
      {
        id: "h1",
        title: "Заголовок 1",
        description: "Крупный заголовок раздела",
        icon: Heading1,
        run: (instance) => instance.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        id: "h2",
        title: "Заголовок 2",
        description: "Второй уровень иерархии",
        icon: Heading2,
        run: (instance) => instance.chain().focus().toggleHeading({ level: 2 }).run(),
      },
      {
        id: "h3",
        title: "Заголовок 3",
        description: "Компактный подзаголовок",
        icon: Heading3,
        run: (instance) => instance.chain().focus().toggleHeading({ level: 3 }).run(),
      },
      {
        id: "bullet",
        title: "Маркированный список",
        description: "Список с буллетами",
        icon: List,
        run: (instance) => instance.chain().focus().toggleBulletList().run(),
      },
      {
        id: "ordered",
        title: "Нумерованный список",
        description: "Список по порядку",
        icon: ListOrdered,
        run: (instance) => instance.chain().focus().toggleOrderedList().run(),
      },
      {
        id: "quote",
        title: "Цитата",
        description: "Выделить важную мысль",
        icon: MessageSquareQuote,
        run: (instance) => instance.chain().focus().toggleBlockquote().run(),
      },
      {
        id: "code",
        title: "Блок кода",
        description: "Вставить пример кода",
        icon: SquareCode,
        run: (instance) => instance.chain().focus().toggleCodeBlock().run(),
      },
      {
        id: "table",
        title: "Таблица MWS",
        description: "Открыть выбор таблицы",
        icon: ListOrdered,
        run: () => onOpenTableRef.current?.(),
      },
      {
        id: "image",
        title: "Изображение",
        description: "Добавить изображение",
        icon: ImagePlus,
        run: () => onOpenImageRef.current?.(),
      },
      {
        id: "page",
        title: "Ссылка на страницу",
        description: "Связать документ с другой страницей",
        icon: Link2,
        run: () => onOpenMentionRef.current?.(),
      },
    ],
    [],
  );

  useEffect(() => {
    editorRef.current = editor ?? null;
    onEditorReady?.(editor ?? null);
    return () => {
      editorRef.current = null;
      lastSerializedFromEditorRef.current = null;
      onEditorReady?.(null);
    };
  }, [editor, onEditorReady]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const normalizedProp = contentJson ?? "";
    if (normalizedProp === lastSerializedFromEditorRef.current) {
      return;
    }

    lastSerializedFromEditorRef.current = normalizedProp;
    editor.commands.setContent(parseEditorContent(contentJson), { emitUpdate: false });
  }, [contentJson, editor]);

  useEffect(() => {
    if (!editor || !containerRef.current) {
      return;
    }

    const { from, empty } = editor.state.selection;
    if (!empty) {
      setSlashState(createClosedSlashState());
      return;
    }

    const parentOffset = editor.state.selection.$from.parentOffset;
    const textBefore = editor.state.selection.$from.parent.textBetween(0, parentOffset, undefined, "\ufffc");
    const slashIndex = textBefore.lastIndexOf("/");

    if (slashIndex === -1) {
      setSlashState(createClosedSlashState());
      return;
    }

    const query = textBefore.slice(slashIndex + 1);
    if (query.includes(" ") || query.includes("\n")) {
      setSlashState(createClosedSlashState());
      return;
    }

    const slashFrom = from - (textBefore.length - slashIndex);
    const coords = editor.view.coordsAtPos(from);
    const containerRect = containerRef.current.getBoundingClientRect();

    setSlashState({
      open: true,
      query: query.toLowerCase(),
      from: slashFrom,
      to: from,
      top: coords.bottom - containerRect.top + 8,
      left: Math.max(16, coords.left - containerRect.left),
    });
  }, [contentJson, editor]);

  const visibleSlashActions = slashActions.filter((item) => {
    if (!slashState.query) {
      return true;
    }

    const haystack = `${item.title} ${item.description}`.toLowerCase();
    return haystack.includes(slashState.query);
  });

  function handleSlashAction(action: SlashAction) {
    if (!editor) {
      return;
    }

    editor.chain().focus().deleteRange({ from: slashState.from, to: slashState.to }).run();
    action.run(editor);
    setSlashState(createClosedSlashState());
  }

  return (
    <div ref={containerRef} className="relative">
      <EditorContent editor={editor} />

      {slashState.open && visibleSlashActions.length > 0 ? (
        <div
          className="absolute z-20 w-80 rounded-3xl border border-white/80 bg-white/95 p-3 shadow-panel backdrop-blur"
          style={{ top: slashState.top, left: slashState.left }}
        >
          <div className="px-3 pb-2 pt-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Быстрые блоки</div>
          <div className="space-y-1">
            {visibleSlashActions.slice(0, 8).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => handleSlashAction(item)}
                  className="flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-slate-50"
                >
                  <div className="mt-0.5 rounded-xl bg-accentSoft p-2 text-accent">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-ink">{item.title}</div>
                    <div className="mt-1 text-xs text-slate-500">{item.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400">
        <span className="rounded-full bg-slate-100 px-3 py-1.5">/ быстрые блоки</span>
        <span className="rounded-full bg-slate-100 px-3 py-1.5">Ctrl/Cmd+S сохранить</span>
        <span className="rounded-full bg-slate-100 px-3 py-1.5">Ctrl/Cmd+K поиск</span>
        <span className="rounded-full bg-slate-100 px-3 py-1.5">Ctrl/Cmd+Alt+1/2/3 заголовки</span>
      </div>
    </div>
  );
}
