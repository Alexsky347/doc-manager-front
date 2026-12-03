import { forEachItem } from "@/lib/forEachItem";
import type { DraggedItem } from "@/lib/dragItems";
import { errorMessage } from "@/lib/errors";
import { fileApi } from "@/services/fileService";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

/**
 * What the page does once an action succeeded, besides refreshing the lists and telling
 * the user: closing the dialog that started it.
 */
interface Done {
  readonly onFilePurged: () => void;
  readonly onTrashEmptied: () => void;
  readonly onFolderCreated: () => void;
  readonly onFolderRenamed: () => void;
  readonly onFolderPurged: () => void;
  readonly onMoved: () => void;
  readonly onTrashedMany: () => void;
  readonly onFileRenamed: () => void;
}

/**
 * Every change to files and folders. Each one refreshes the lists and counts, and reports
 * its outcome in a toast; trashing offers to undo.
 */
export function useFileMutations(done: Done) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const invalidateFiles = () => {
    queryClient.invalidateQueries({ queryKey: ["files"] });
    queryClient.invalidateQueries({ queryKey: ["file-counts"] });
  };

  // Every action reports its failure: the message comes from the backend
  const notifyError = (error: Error) => toast.error(errorMessage(error));

  const restoreFile = useMutation({
    mutationFn: fileApi.restoreFile,
    onSuccess: () => {
      invalidateFiles();
      toast.success(t("toast.fileRestored"));
    },
    onError: notifyError,
  });

  // No confirmation: the file goes to the trash, and the toast offers to take it back
  const trashFile = useMutation({
    mutationFn: ({ uuid }: { uuid: string; name: string }) => fileApi.deleteFile(uuid),
    onSuccess: (_result, { uuid, name }) => {
      invalidateFiles();
      toast.success(t("toast.fileTrashed", { name }), {
        action: { label: t("common.undo"), onClick: () => restoreFile.mutate(uuid) },
      });
    },
    onError: notifyError,
  });

  const purgeFile = useMutation({
    mutationFn: fileApi.purgeFile,
    onSuccess: () => {
      invalidateFiles();
      done.onFilePurged();
      toast.success(t("toast.fileDeleted"));
    },
    onError: notifyError,
  });

  // Variable: the number of items, for the message
  const emptyTrash = useMutation<unknown, Error, number>({
    mutationFn: () => fileApi.emptyTrash(),
    onSuccess: (_result, count) => {
      invalidateFiles();
      done.onTrashEmptied();
      toast.success(t("toast.trashEmptied", { count }));
    },
    onError: notifyError,
  });

  const renameFile = useMutation({
    mutationFn: ({ uuid, newFilename }: { uuid: string; newFilename: string }) =>
      fileApi.renameFile(uuid, newFilename),
    onSuccess: () => {
      invalidateFiles();
      done.onFileRenamed();
      toast.success(t("toast.fileRenamed"));
    },
    onError: notifyError,
  });

  // Folder dialogs show their own errors
  const createFolder = useMutation({
    mutationFn: fileApi.createFolder,
    onSuccess: (folder) => {
      invalidateFiles();
      done.onFolderCreated();
      toast.success(t("toast.folderCreated", { name: folder.name }));
    },
  });

  const renameFolder = useMutation({
    mutationFn: fileApi.renameFolder,
    onSuccess: () => {
      invalidateFiles();
      done.onFolderRenamed();
      toast.success(t("toast.folderRenamed"));
    },
  });

  const restoreFolder = useMutation({
    mutationFn: fileApi.restoreFolder,
    onSuccess: () => {
      invalidateFiles();
      toast.success(t("toast.folderRestored"));
    },
    onError: notifyError,
  });

  const trashFolder = useMutation({
    mutationFn: ({ uuid }: { uuid: string; name: string }) => fileApi.deleteFolder(uuid),
    onSuccess: (_result, { uuid, name }) => {
      invalidateFiles();
      toast.success(t("toast.folderTrashed", { name }), {
        action: { label: t("common.undo"), onClick: () => restoreFolder.mutate(uuid) },
      });
    },
    onError: notifyError,
  });

  const purgeFolder = useMutation({
    mutationFn: fileApi.purgeFolder,
    onSuccess: () => {
      invalidateFiles();
      done.onFolderPurged();
      toast.success(t("toast.folderDeleted"));
    },
    onError: notifyError,
  });

  // The Move dialog shows the error too, and stays open
  const move = useMutation({
    mutationFn: ({ items, folderUuid }: { items: DraggedItem[]; folderUuid: string }) =>
      forEachItem(items, (item) =>
        item.isFolder
          ? fileApi.moveFolder({ uuid: item.uuid, folderUuid })
          : fileApi.moveFile({ uuid: item.uuid, folderUuid }),
      ),
    onSuccess: (count) => {
      invalidateFiles();
      done.onMoved();
      toast.success(t("toast.moved", { count }));
    },
    onError: (error) => {
      invalidateFiles();
      notifyError(error);
    },
  });

  // Several items to the trash at once, with one Undo for all of them
  const trashMany = useMutation({
    mutationFn: (items: DraggedItem[]) =>
      forEachItem(items, (item) => (item.isFolder ? fileApi.deleteFolder(item.uuid) : fileApi.deleteFile(item.uuid))),
    onSuccess: (count, items) => {
      invalidateFiles();
      done.onTrashedMany();
      toast.success(t("toast.trashedMany", { count }), {
        action: {
          label: t("common.undo"),
          onClick: () =>
            forEachItem(items, (item) =>
              item.isFolder ? fileApi.restoreFolder(item.uuid) : fileApi.restoreFile(item.uuid),
            )
              .then(() => toast.success(t("toast.restored")))
              .catch(notifyError)
              .finally(invalidateFiles),
        },
      });
    },
    onError: (error) => {
      invalidateFiles();
      notifyError(error);
    },
  });

  return {
    invalidateFiles,
    restoreFile,
    trashFile,
    purgeFile,
    emptyTrash,
    renameFile,
    createFolder,
    renameFolder,
    restoreFolder,
    trashFolder,
    purgeFolder,
    move,
    trashMany,
  };
}
