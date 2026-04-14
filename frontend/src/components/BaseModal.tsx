import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Card } from "@/components/primitives/Card";

export function BaseModal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 p-3 backdrop-blur-sm sm:p-6 lg:p-8">
      <Card className="max-h-[90vh] w-full max-w-4xl overflow-auto border-white/70 shadow-panel sm:rounded-[32px]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-8 sm:py-6">
          <h3 className="text-xl font-bold text-ink sm:text-2xl">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </Card>
    </div>
  );
}
