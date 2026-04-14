import { Link } from "react-router-dom";
import { Card } from "@/components/primitives/Card";

const scenarios = [
  { to: "/comments", title: "Маршрут страницы", desc: "Базовый integration-ready экран. Для реальной страницы задайте VITE_DEFAULT_PAGE_ID или откройте /editor/:pageId." },
  { to: "/comments", title: "Комментарии", desc: "Основной сценарий редактора с правой панелью обсуждений." },
  { to: "/comments-empty", title: "Комментарии: пусто", desc: "Пустое состояние обсуждений." },
  { to: "/comments-loading", title: "Комментарии: loading", desc: "Скелетоны правой панели." },
  { to: "/comments-error", title: "Комментарии: error", desc: "Ошибка загрузки тредов." },
  { to: "/backlinks", title: "Backlinks", desc: "Список обратных ссылок." },
  { to: "/backlinks-empty", title: "Backlinks: пусто", desc: "Нет связанных страниц." },
  { to: "/backlinks-loading", title: "Backlinks: loading", desc: "Загрузка knowledge-связей." },
  { to: "/history", title: "История", desc: "Просмотр версий и restore bar." },
  { to: "/history-modal", title: "История комментариев", desc: "Отдельная модалка истории обсуждений." },
  { to: "/comment-access", title: "Доступ к комментариям", desc: "Popover с правами комментирования." },
  { to: "/offline", title: "Оффлайн", desc: "Работа без соединения." },
  { to: "/draft-recovery", title: "Восстановление черновика", desc: "Найден локальный unsynced draft." },
  { to: "/draft-conflict", title: "Конфликт черновика", desc: "Локальная и серверная версии расходятся." },
  { to: "/reconnecting", title: "Переподключение", desc: "Соединение восстанавливается." },
  { to: "/sync-error", title: "Ошибка синхронизации", desc: "Не удалось отправить изменения." },
  { to: "/table-deleted", title: "Таблица удалена", desc: "Источник embed-блока больше недоступен." },
  { to: "/table-no-access", title: "Нет доступа к таблице", desc: "Состояние ограниченного доступа." },
  { to: "/mention-broken", title: "Сломанная ссылка", desc: "Удаленная страница в page mention." },
  { to: "/collaboration", title: "Коллаборация", desc: "Курсоры и активные участники." },
  { to: "/image-upload", title: "Загрузка изображения", desc: "Базовая модалка выбора файла." },
  { to: "/image-uploading", title: "Изображение: uploading", desc: "Прогресс загрузки файла." },
  { to: "/image-upload-error", title: "Изображение: error", desc: "Ошибка загрузки или неверный формат." },
  { to: "/image-upload-success", title: "Изображение: success", desc: "Успешная подготовка изображения к вставке." },
];

export function ScenarioGrid() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {scenarios.map((scenario) => (
        <Link key={scenario.to} to={scenario.to} className="block transition hover:-translate-y-0.5">
          <Card className="p-6 transition hover:shadow-panel">
            <div className="text-lg font-semibold text-ink">{scenario.title}</div>
            <p className="mt-2 text-sm leading-6 text-slate-500">{scenario.desc}</p>
            <div className="mt-5 text-sm font-semibold text-accent">Открыть сценарий</div>
          </Card>
        </Link>
      ))}
    </div>
  );
}
