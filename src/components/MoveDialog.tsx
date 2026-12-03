import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { DraggedItem } from "@/lib/dragItems";
import { fileApi } from "@/services/fileService";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Folder, Home, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";

interface MoveDialogProps {
  // null: closed
  readonly items: DraggedItem[] | null;
  // Folder the items are in now ("" when they come from different folders): browsing starts there
  readonly startFolderUuid: string;
  readonly error?: string | null;
  readonly isPending?: boolean;
  readonly onConfirm: (folderUuid: string) => void;
  readonly onCancel: () => void;
}

/**
 * Lets the user browse the folder tree and pick a destination.
 */
export function MoveDialog({
  items,
  startFolderUuid,
  error,
  isPending,
  onConfirm,
  onCancel,
}: Readonly<MoveDialogProps>) {
  const { t } = useTranslation();
  const [folderUuid, setFolderUuid] = useState(startFolderUuid);

  useEffect(() => {
    if (items) {
      setFolderUuid(startFolderUuid);
    }
  }, [items, startFolderUuid]);

  const { data, isLoading } = useQuery({
    queryKey: ["move-browse", folderUuid],
    queryFn: () => fileApi.listFiles({ folderUuid, limit: 1 }),
    enabled: items !== null,
  });
  // A folder cannot go into itself: hide moved folders from the choices
  const moved = new Set((items ?? []).filter((item) => item.isFolder).map((item) => item.uuid));
  const folders = (data?.folders ?? []).filter((folder) => !moved.has(folder.uuid));
  const title = t("move.title", { count: items?.length ?? 0, name: items?.[0]?.name ?? "" });

  return (
    <Dialog open={items !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{title}</DialogTitle>
          <DialogDescription>{t("move.choose")}</DialogDescription>
        </DialogHeader>

        <nav className="flex flex-wrap items-center gap-1 text-sm">
          <button type="button" className="flex items-center gap-1 hover:underline" onClick={() => setFolderUuid("")}>
            <Home className="h-4 w-4" />
            {t("common.home")}
          </button>
          {data?.path.map((folder) => (
            <span key={folder.uuid} className="flex items-center gap-1">
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
              <button type="button" className="hover:underline" onClick={() => setFolderUuid(folder.uuid)}>
                {folder.name}
              </button>
            </span>
          ))}
        </nav>

        <div className="max-h-64 min-h-24 overflow-y-auto rounded border">
          {isLoading ? (
            <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin" />
          ) : folders.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">{t("move.noSubfolder")}</p>
          ) : (
            folders.map((folder) => (
              <button
                key={folder.uuid}
                type="button"
                onClick={() => setFolderUuid(folder.uuid)}
                className="flex w-full items-center gap-2 border-b px-3 py-2 text-left last:border-b-0 hover:bg-muted"
              >
                <Folder className="h-4 w-4 text-amber-500" />
                <span className="truncate">{folder.name}</span>
              </button>
            ))
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={isPending}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => onConfirm(folderUuid)} disabled={isPending || folderUuid === startFolderUuid}>
            {isPending ? t("move.moving") : t("move.here")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
