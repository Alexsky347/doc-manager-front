import i18n from "@/i18n";
import { errorMessage } from "@/lib/errors";
import { fileApi } from "@/services/fileService";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  loaded: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
}

// Finished uploads stay listed this long
const DONE_DISPLAY_MS = 4000;

/**
 * Uploads files one after the other and tracks each one's progress.
 */
export function useUploadQueue() {
  const queryClient = useQueryClient();
  const [uploads, setUploads] = useState<UploadItem[]>([]);

  const update = useCallback((id: string, change: Partial<UploadItem>) => {
    setUploads((items) => items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }, []);

  const dismiss = useCallback((id: string) => {
    setUploads((items) => items.filter((item) => item.id !== id));
  }, []);

  const upload = useCallback(
    async (files: File[], folderUuid: string) => {
      const queued = files.map((file) => ({
        file,
        item: {
          id: crypto.randomUUID(),
          name: file.name,
          size: file.size,
          loaded: 0,
          status: "queued" as const,
        },
      }));
      setUploads((items) => [...items, ...queued.map(({ item }) => item)]);

      for (const { file, item } of queued) {
        update(item.id, { status: "uploading" });
        try {
          await fileApi.uploadFile({
            file,
            folderUuid,
            onProgress: (loaded) => update(item.id, { loaded }),
          });
          update(item.id, { status: "done", loaded: file.size });
          setTimeout(() => dismiss(item.id), DONE_DISPLAY_MS);
          queryClient.invalidateQueries({ queryKey: ["files"] });
          queryClient.invalidateQueries({ queryKey: ["file-counts"] });
        } catch (error) {
          const message = errorMessage(error, i18n.t("toast.uploadFailed"));
          update(item.id, { status: "error", error: message });
          toast.error(`${file.name}: ${message}`);
        }
      }
    },
    [dismiss, queryClient, update],
  );

  const isUploading = uploads.some((item) => item.status === "queued" || item.status === "uploading");

  return { uploads, upload, dismiss, isUploading };
}
