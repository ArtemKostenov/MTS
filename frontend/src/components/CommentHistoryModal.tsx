import { LoaderCircle } from "lucide-react";
import type { CommentThread } from "@/types/wiki";
import { BaseModal } from "@/components/BaseModal";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";

export function CommentHistoryModal({
  onClose,
  comments,
  isLoading = false,
  errorMessage = null,
}: {
  onClose: () => void;
  comments: CommentThread[];
  isLoading?: boolean;
  errorMessage?: string | null;
}) {
  return (
    <BaseModal title="История комментариев" onClose={onClose}>
      <div className="space-y-3 p-5 sm:p-8">
        {isLoading ? (
          <Card className="p-6 text-sm text-slate-500">
            <LoaderCircle className="mr-2 inline h-4 w-4 animate-spin text-accent" />
            Загружаем историю комментариев…
          </Card>
        ) : errorMessage ? (
          <Card className="p-6 text-sm leading-6 text-rose-700">{errorMessage}</Card>
        ) : comments.length === 0 ? (
          <Card className="p-6 text-sm leading-6 text-slate-500">История комментариев пока пуста.</Card>
        ) : (
          comments.map((item) => (
            <Card key={item.id} className="p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="text-sm font-semibold text-ink">{item.author}</div>
                <div className="text-xs text-slate-400">{item.time}</div>
              </div>
              {item.selection && <div className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">{item.selection}</div>}
              <p className="mt-3 text-sm leading-6 text-slate-600">{item.body}</p>
              {item.replies?.map((reply) => (
                <div key={reply.id} className="mt-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span className="font-semibold text-ink">{reply.author}: </span>
                  {reply.body}
                </div>
              ))}
            </Card>
          ))
        )}

        <div className="flex justify-end pt-2">
          <Button variant="primary" size="sm" onClick={onClose}>
            Закрыть
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}
