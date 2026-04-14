import { RefreshCcw } from "lucide-react";

export function ReconnectBanner() {
  return (
    <div className="mb-6 inline-flex items-center gap-3 rounded-2xl bg-sky-50 px-5 py-4 text-sm font-medium text-sky-700">
      <RefreshCcw className="h-4 w-4 animate-spin" />
      Соединение восстанавливается. Повторяем синхронизацию черновика…
    </div>
  );
}
