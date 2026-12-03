import type { UploadItem } from "@/hooks/useUploadQueue";
import { formatFileSize } from "@/services/fileService";
import { CheckCircle2, Loader2, X, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

interface UploadPanelProps {
  readonly uploads: UploadItem[];
  readonly onDismiss: (id: string) => void;
}

/**
 * Progress of the uploads in progress, bottom right of the screen.
 */
export function UploadPanel({ uploads, onDismiss }: Readonly<UploadPanelProps>) {
  const { t } = useTranslation();
  if (uploads.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 left-4 z-40 max-h-72 overflow-y-auto rounded-lg border bg-card p-3 shadow-lg sm:left-auto sm:w-96">
      <p className="mb-2 text-sm font-semibold">{t("upload.title")}</p>
      <ul className="space-y-3">
        {uploads.map((item) => {
          const percent = item.size > 0 ? Math.round((item.loaded / item.size) * 100) : 100;
          return (
            <li key={item.id} className="text-sm">
              <div className="flex items-center gap-2">
                {item.status === "done" && <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />}
                {item.status === "error" && <XCircle className="h-4 w-4 shrink-0 text-red-600" />}
                {(item.status === "uploading" || item.status === "queued") && (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                )}
                <span className="min-w-0 flex-1 truncate" title={item.name}>
                  {item.name}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {item.status === "queued" ? t("upload.waiting") : item.status === "error" ? t("upload.failed") : `${percent}%`}
                </span>
                {(item.status === "done" || item.status === "error") && (
                  <button
                    type="button"
                    onClick={() => onDismiss(item.id)}
                    aria-label={t("upload.hide", { name: item.name })}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              {item.status !== "error" ? (
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-muted">
                  <div
                    className={`h-full rounded transition-all ${item.status === "done" ? "bg-green-600" : "bg-primary"}`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              ) : (
                <p className="mt-1 truncate text-xs text-red-600" title={item.error}>
                  {item.error}
                </p>
              )}
              {item.status === "uploading" && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatFileSize(item.loaded)} / {formatFileSize(item.size)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
