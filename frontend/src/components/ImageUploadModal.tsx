import { useMemo, useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, UploadCloud } from "lucide-react";
import { BaseModal } from "@/components/BaseModal";
import { Button } from "@/components/primitives/Button";
import type { PageImage } from "@/types/wiki";

type ImageUploadMode = "idle" | "uploading" | "error" | "success";

function createImagePayload(src: string): PageImage {
  return {
    id: `image-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    src,
    alt: null,
    caption: null,
  };
}

export function ImageUploadModal({
  onClose,
  onInsertImage,
  mode = "idle",
}: {
  onClose: () => void;
  onInsertImage: (image: PageImage) => void;
  mode?: ImageUploadMode;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewSrc, setPreviewSrc] = useState("");
  const [status, setStatus] = useState<ImageUploadMode>(mode);
  const [errorMessage, setErrorMessage] = useState("");

  const helperText = useMemo(() => {
    if (status === "uploading") {
      return "Подготавливаем изображение для вставки в документ…";
    }
    if (status === "error") {
      return errorMessage || "Не удалось обработать изображение.";
    }
    if (status === "success") {
      return "Изображение готово к вставке в страницу.";
    }
    return "Выберите локальный файл изображения.";
  }, [errorMessage, status]);

  function finalizeInsert(src: string) {
    onInsertImage(createImagePayload(src));
    onClose();
  }

  function handleChooseFile() {
    inputRef.current?.click();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setStatus("error");
      setErrorMessage("Поддерживаются только изображения.");
      return;
    }

    setStatus("uploading");
    setErrorMessage("");

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        setStatus("error");
        setErrorMessage("Не удалось прочитать файл.");
        return;
      }

      setPreviewSrc(result);
      setStatus("success");
    };
    reader.onerror = () => {
      setStatus("error");
      setErrorMessage("Не удалось прочитать файл.");
    };
    reader.readAsDataURL(file);
  }

  return (
    <BaseModal title="Загрузить изображение" onClose={onClose}>
      <div className="p-8">
        <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />

        <div className="rounded-[28px] border border-dashed border-accent/30 bg-slate-50 px-8 py-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accentSoft text-accent">
            {previewSrc ? <ImagePlus className="h-8 w-8" /> : <UploadCloud className="h-8 w-8" />}
          </div>
          <div className="mt-5 text-xl font-semibold text-ink">
            {previewSrc ? "Изображение подготовлено" : "Перетащите изображение сюда или выберите файл"}
          </div>
          <div className={`mt-2 text-sm ${status === "error" ? "text-rose-600" : "text-slate-500"}`}>{helperText}</div>
          <Button type="button" variant="primary" className="mt-6" onClick={handleChooseFile}>
            Выбрать файл
          </Button>
        </div>

        {previewSrc ? (
          <div className="mt-6 overflow-hidden rounded-[24px] border border-line bg-slate-50 p-4">
            <img src={previewSrc} alt="Предпросмотр" className="max-h-[320px] w-full rounded-[18px] object-contain" />
          </div>
        ) : null}

        <div className="mt-6 flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Отмена
          </Button>
          <Button type="button" variant="primary" onClick={() => finalizeInsert(previewSrc)} disabled={!previewSrc}>
            Вставить в документ
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}
