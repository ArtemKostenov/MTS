import type { ReactNode } from "react";

interface MarkdownPreviewProps {
  markdown: string;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(!?\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|_[^_]+_|https?:\/\/\S+)/g;
  let lastIndex = 0;
  let tokenIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const value = match[0];
    const start = match.index ?? 0;

    if (start > lastIndex) {
      tokens.push(text.slice(lastIndex, start));
    }

    if (value.startsWith("`") && value.endsWith("`")) {
      tokens.push(
        <code key={`${keyPrefix}-code-${tokenIndex}`} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.95em] text-slate-700">
          {value.slice(1, -1)}
        </code>,
      );
    } else if (value.startsWith("**") && value.endsWith("**")) {
      tokens.push(
        <strong key={`${keyPrefix}-strong-${tokenIndex}`} className="font-semibold text-ink">
          {value.slice(2, -2)}
        </strong>,
      );
    } else if (value.startsWith("_") && value.endsWith("_")) {
      tokens.push(
        <em key={`${keyPrefix}-em-${tokenIndex}`} className="italic">
          {value.slice(1, -1)}
        </em>,
      );
    } else if (value.startsWith("![")) {
      const imageMatch = value.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      tokens.push(
        <span key={`${keyPrefix}-image-${tokenIndex}`} className="inline-flex items-center rounded-full bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700">
          изображение: {imageMatch?.[1] || imageMatch?.[2] || value}
        </span>,
      );
    } else if (value.startsWith("[")) {
      const linkMatch = value.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      tokens.push(
        <a
          key={`${keyPrefix}-link-${tokenIndex}`}
          href={linkMatch?.[2] || "#"}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-accent underline decoration-accent/40 underline-offset-4"
        >
          {linkMatch?.[1] || value}
        </a>,
      );
    } else {
      tokens.push(
        <a
          key={`${keyPrefix}-url-${tokenIndex}`}
          href={value}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-accent underline decoration-accent/40 underline-offset-4"
        >
          {value}
        </a>,
      );
    }

    lastIndex = start + value.length;
    tokenIndex += 1;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function renderMarkdownBlocks(markdown: string) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let listItems: { type: "ul" | "ol"; content: string; checked?: boolean }[] = [];
  let codeLines: string[] = [];
  let paragraph: string[] = [];
  let inCodeFence = false;

  const flushParagraph = () => {
    if (!paragraph.length) {
      return;
    }

    const content = paragraph.join(" ").trim();
    if (content) {
      blocks.push(
        <p key={`p-${blocks.length}`} className="text-base leading-8 text-slate-700">
          {renderInline(content, `p-${blocks.length}`)}
        </p>,
      );
    }
    paragraph = [];
  };

  const flushList = () => {
    if (!listItems.length) {
      return;
    }

    const listType = listItems[0].type;
    const listKey = `${listType}-${blocks.length}`;
    const items = listItems.map((item, index) => (
      <li key={`${listKey}-${index}`} className="flex items-start gap-3 text-base leading-8 text-slate-700">
        {typeof item.checked === "boolean" ? (
          <span className={`mt-2 inline-block h-4 w-4 rounded border ${item.checked ? "border-emerald-500 bg-emerald-500" : "border-slate-300 bg-white"}`} />
        ) : null}
        <span>{renderInline(item.content, `${listKey}-item-${index}`)}</span>
      </li>
    ));

    blocks.push(
      listType === "ol" ? (
        <ol key={listKey} className="list-decimal space-y-2 pl-6 marker:text-slate-400">
          {items}
        </ol>
      ) : (
        <ul key={listKey} className="space-y-2">
          {items}
        </ul>
      ),
    );

    listItems = [];
  };

  const flushCode = () => {
    if (!codeLines.length) {
      return;
    }

    blocks.push(
      <pre key={`code-${blocks.length}`} className="overflow-x-auto rounded-[20px] bg-slate-950 px-4 py-4 text-sm leading-7 text-slate-100">
        <code>{codeLines.join("\n")}</code>
      </pre>,
    );
    codeLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();

    if (line.startsWith("```")) {
      flushParagraph();
      flushList();
      if (inCodeFence) {
        flushCode();
      }
      inCodeFence = !inCodeFence;
      continue;
    }

    if (inCodeFence) {
      codeLines.push(rawLine);
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    const checklistMatch = line.match(/^-\s\[( |x)\]\s+(.+)$/i);
    if (checklistMatch) {
      flushParagraph();
      listItems.push({ type: "ul", checked: checklistMatch[1].toLowerCase() === "x", content: checklistMatch[2] });
      continue;
    }

    const bulletMatch = line.match(/^-\s+(.+)$/);
    if (bulletMatch) {
      flushParagraph();
      listItems.push({ type: "ul", content: bulletMatch[1] });
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      listItems.push({ type: "ol", content: orderedMatch[1] });
      continue;
    }

    flushList();

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1].length;
      const className = level === 1 ? "text-3xl font-bold tracking-tight text-ink" : level === 2 ? "text-2xl font-bold tracking-tight text-ink" : "text-xl font-semibold text-ink";
      blocks.push(
        <div key={`heading-${blocks.length}`} className={className}>
          {renderInline(headingMatch[2], `heading-${blocks.length}`)}
        </div>,
      );
      continue;
    }

    const quoteMatch = line.match(/^>\s+(.+)$/);
    if (quoteMatch) {
      flushParagraph();
      blocks.push(
        <blockquote key={`quote-${blocks.length}`} className="rounded-r-2xl border-l-4 border-accent bg-accentSoft/40 px-4 py-3 text-base italic leading-8 text-slate-700">
          {renderInline(quoteMatch[1], `quote-${blocks.length}`)}
        </blockquote>,
      );
      continue;
    }

    paragraph.push(line.trim());
  }

  flushParagraph();
  flushList();
  flushCode();

  return blocks;
}

export function MarkdownPreview({ markdown }: MarkdownPreviewProps) {
  return (
    <div className="rounded-[24px] border border-line bg-white p-5 sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-slate-500">Превью Markdown</div>
        <div className="text-xs text-slate-400">Заголовки, списки, жирный, курсив, код, ссылки и цитаты</div>
      </div>

      {markdown.trim() ? (
        <div className="space-y-4 rounded-[20px] border border-line bg-slate-50 p-5">{renderMarkdownBlocks(markdown)}</div>
      ) : (
        <div className="rounded-[20px] border border-dashed border-line bg-slate-50 px-5 py-8 text-sm text-slate-500">
          Начните писать в markdown, и здесь появится живое превью документа.
        </div>
      )}
    </div>
  );
}
