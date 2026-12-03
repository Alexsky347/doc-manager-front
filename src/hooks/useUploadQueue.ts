import i18n from "@/i18n";
import { errorMessage } from "@/lib/errors";
import { fileApi } from "@/services/fileService";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export interface UploadItem {
  id: string;
  name: string;
  size: number;
  loaded: number;
  status: "queued" | "uploading" | "done" | "error" | "cancelled";
  error?: string;
}

// Finished uploads stay listed this long
const DONE_DISPLAY_MS = 4000;

/**
 * Uploads files one after the other and tracks each one's progress. Uploads can be
 * cancelled one by one; leaving the page cancels them all.
 */
export function useUploadQueue() {
  const queryClient = useQueryClient();
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  // Upload in progress of each item, and items cancelled while queued
  const controllers = useRef(new Map<string, AbortController>());
  const cancelled = useRef(new Set<string>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const running = controllers.current;
    const pending = timers.current;
    return () => {
      running.forEach((controller) => controller.abort());
      pending.forEach(clearTimeout);
    };
  }, []);

  const update = useCallback((id: string, change: Partial<UploadItem>) => {
    setUploads((items) => items.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }, []);

  const dismiss = useCallback((id: string) => {
    setUploads((items) => items.filter((item) => item.id !== id));
  }, []);

  const dismissLater = useCallback(
    (id: string) => {
      const timer = setTimeout(() => {
        timers.current.delete(timer);
        dismiss(id);
      }, DONE_DISPLAY_MS);
      timers.current.add(timer);
    },
    [dismiss],
  );

  const cancel = useCallback(
    (id: string) => {
      cancelled.current.add(id);
      controllers.current.get(id)?.abort();
      update(id, { status: "cancelled" });
      dismissLater(id);
    },
    [dismissLater, update],
  );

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
        if (cancelled.current.delete(item.id)) {
          continue;
        }
        const controller = new AbortController();
        controllers.current.set(item.id, controller);
        update(item.id, { status: "uploading" });
        try {
          await fileApi.uploadFile({
            file,
            folderUuid,
            onProgress: (loaded) => update(item.id, { loaded }),
            signal: controller.signal,
          });
          update(item.id, { status: "done", loaded: file.size });
          dismissLater(item.id);
          queryClient.invalidateQueries({ queryKey: ["files"] });
          queryClient.invalidateQueries({ queryKey: ["file-counts"] });
        } catch (error) {
          if (controller.signal.aborted) {
            // Cancelled by the user (already shown), or the page was left
            cancelled.current.delete(item.id);
          } else {
            const message = errorMessage(error, i18n.t("toast.uploadFailed"));
            update(item.id, { status: "error", error: message });
            toast.error(`${file.name}: ${message}`);
          }
        } finally {
          controllers.current.delete(item.id);
        }
      }
    },
    [dismissLater, queryClient, update],
  );

  const isUploading = uploads.some((item) => item.status === "queued" || item.status === "uploading");

  return { uploads, upload, cancel, dismiss, isUploading };
}
