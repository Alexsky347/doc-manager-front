import type { UploadItem } from "@/hooks/useUploadQueue";
import { formatFileSize } from "@/services/fileService";
import { Ban, CheckCircle2, Loader2, X, XCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

interface UploadPanelProps {
  readonly uploads: UploadItem[];
  readonly onCancel: (id: string) => void;
  readonly onDismiss: (id: string) => void;
}

const isActive = (item: UploadItem) => item.status === "uploading" || item.status === "queued";

/**
 * Progress of the uploads in progress, bottom right of the screen.
 */
export function UploadPanel({ uploads, onCancel, onDismiss }: Readonly<UploadPanelProps>) {
  const { t } = useTranslation();
  if (uploads.length === 0) {
    return null;
  }

  const statusText = (item: UploadItem, percent: number) => {
    switch (item.status) {
      case "queued":
        return t("upload.waiting");
      case "error":
        return t("upload.failed");
      case "cancelled":
        return t("upload.cancelled");
      default:
        return `${percent}%`;
    }
  };

  return (
    <section
      aria-label={t("upload.title")}
      className="fixed bottom-4 right-4 left-4 z-40 max-h-72 overflow-y-auto rounded-lg border bg-card p-3 shadow-lg sm:left-auto sm:w-96"
    >
      <p className="mb-2 text-sm font-semibold">{t("upload.title")}</p>
      <ul className="space-y-3">
        {uploads.map((item) => {
          const percent = item.size > 0 ? Math.round((item.loaded / item.size) * 100) : 100;
          return (
            <li key={item.id} className="text-sm">
              <div className="flex items-center gap-2">
                {item.status === "done" && <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />}
                {item.status === "error" && <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />}
                {item.status === "cancelled" && <Ban className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
                {isActive(item) && (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
                )}
                <span className="min-w-0 flex-1 truncate" title={item.name}>
                  {item.name}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{statusText(item, percent)}</span>
                {isActive(item) ? (
                  <button
                    type="button"
                    onClick={() => onCancel(item.id)}
                    aria-label={t("upload.cancel", { name: item.name })}
                    title={t("upload.cancel", { name: item.name })}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onDismiss(item.id)}
                    aria-label={t("upload.hide", { name: item.name })}
                    title={t("upload.hide", { name: item.name })}
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {item.status === "error" ? (
                <p className="mt-1 truncate text-xs text-red-600" title={item.error} role="alert">
                  {item.error}
                </p>
              ) : (
                item.status !== "cancelled" && (
                  <div
                    className="mt-1 h-1.5 overflow-hidden rounded bg-muted"
                    role="progressbar"
                    aria-label={item.name}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                  >
                    <div
                      className={`h-full rounded transition-all motion-reduce:transition-none ${item.status === "done" ? "bg-green-600" : "bg-primary"}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                )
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
    </section>
  );
}
