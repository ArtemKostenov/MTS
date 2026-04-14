import type { ReactNode } from "react";

export function SectionTitle({
  eyebrow,
  title,
  description,
  icon,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: ReactNode;
}) {
  return (
    <div>
      {eyebrow ? <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">{eyebrow}</div> : null}
      <div className="mt-2 flex items-center gap-3">
        {icon}
        <div className="text-lg font-semibold text-ink">{title}</div>
      </div>
      {description ? <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p> : null}
    </div>
  );
}
