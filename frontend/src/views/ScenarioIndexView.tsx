import { Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "@/components/primitives/Badge";
import { Button } from "@/components/primitives/Button";
import { Card } from "@/components/primitives/Card";

const defaultPageId = (import.meta.env.VITE_DEFAULT_PAGE_ID as string | undefined)?.trim() || "";

const primaryHref = defaultPageId ? `/editor/${defaultPageId}?tablePicker=1` : "/comments?tablePicker=1";

export function ScenarioIndexView() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(124,58,237,0.12),_transparent_34%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-6 py-8 sm:px-8 lg:px-10">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center">
        <Card className="w-full overflow-hidden rounded-[44px] border-white/80 bg-white/94 p-8 shadow-panel sm:p-14 lg:min-h-[78vh] lg:p-20">
          <div className="mx-auto flex max-w-4xl min-h-[60vh] flex-col items-center justify-center text-center">
            <Badge variant="accent" className="bg-accentSoft/80">
              <Sparkles className="h-3.5 w-3.5" />
              WikiLive для MWS Tables
            </Badge>

            <h1 className="mt-8 max-w-4xl font-display text-4xl font-extrabold tracking-tight text-ink sm:text-5xl lg:text-7xl">
              Единое пространство, где страницы и таблицы работают вместе.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Откройте редактор, создайте страницу, вставьте таблицу MWS Tables и начните собирать знания в одном рабочем модуле.
            </p>

            <div className="mt-12 flex items-center justify-center">
              <Link to={primaryHref}>
                <Button className="min-w-[280px] justify-center rounded-[22px] bg-accent px-8 py-5 text-lg font-semibold text-white shadow-[0_20px_50px_rgba(124,92,255,0.28)] transition hover:bg-[#6a4df5]">
                  Начать сейчас
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
