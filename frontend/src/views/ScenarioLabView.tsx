import { Link } from "react-router-dom";
import { ScenarioGrid } from "@/components/ScenarioGrid";
import { Badge } from "@/components/primitives/Badge";
import { Button } from "@/components/primitives/Button";

const defaultPageId = (import.meta.env.VITE_DEFAULT_PAGE_ID as string | undefined)?.trim() || "";

export function ScenarioLabView() {
  return (
    <div className="min-h-screen px-8 py-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <Badge variant="accent">Лаборатория состояний</Badge>
          <h1 className="mt-4 font-display text-5xl font-extrabold tracking-tight text-ink">WikiLive Scenario Lab</h1>
          <p className="mt-4 max-w-3xl text-lg leading-8 text-slate-500">
            Здесь сохранены отдельные технические состояния интерфейса для визуальной проверки, регрессии и быстрой ручной отладки перед демонстрацией.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/">
              <Button variant="secondary">Вернуться на приветственный экран</Button>
            </Link>
            {defaultPageId && (
              <Link to={`/editor/${defaultPageId}`}>
                <Button>Открыть реальный редактор</Button>
              </Link>
            )}
          </div>
        </div>
        <ScenarioGrid />
      </div>
    </div>
  );
}
