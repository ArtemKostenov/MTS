import { Lock, Users } from "lucide-react";
import { Card } from "@/components/primitives/Card";

export function CommentAccessPopover() {
  return (
    <Card className="w-full max-w-sm p-5 shadow-panel">
      <div className="text-lg font-semibold text-ink">Доступ к комментариям</div>
      <p className="mt-2 text-sm leading-6 text-slate-500">Укажите, кто может оставлять комментарии в этом документе.</p>

      <div className="mt-5 space-y-3">
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-accent bg-accentSoft p-4">
          <input type="radio" name="comment-access" defaultChecked className="mt-1" />
          <Users className="mt-0.5 h-4 w-4 text-accent" />
          <div>
            <div className="text-sm font-semibold text-accent">Все пользователи</div>
            <div className="mt-1 text-sm text-slate-500">Любой участник пространства может комментировать страницу.</div>
          </div>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-4">
          <input type="radio" name="comment-access" className="mt-1" />
          <Lock className="mt-0.5 h-4 w-4 text-slate-400" />
          <div>
            <div className="text-sm font-semibold text-ink">Только создатель страницы</div>
            <div className="mt-1 text-sm text-slate-500">Комментарии доступны только автору документа.</div>
          </div>
        </label>
      </div>
    </Card>
  );
}
