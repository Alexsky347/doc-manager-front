import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fileApi } from "@/services/fileService";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Folder, Home, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

interface MoveDialogProps {
  readonly item: { name: string; uuid: string; isFolder: boolean } | null;
  // Folder the item is in now: browsing starts there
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
  item,
  startFolderUuid,
  error,
  isPending,
  onConfirm,
  onCancel,
}: Readonly<MoveDialogProps>) {
  const [folderUuid, setFolderUuid] = useState(startFolderUuid);

  useEffect(() => {
    if (item) {
      setFolderUuid(startFolderUuid);
    }
  }, [item, startFolderUuid]);

  const { data, isLoading } = useQuery({
    queryKey: ["move-browse", folderUuid],
    queryFn: () => fileApi.listFiles({ folderUuid, limit: 1 }),
    enabled: item !== null,
  });
  // A folder cannot go into itself: hide it from the choices
  const folders = (data?.folders ?? []).filter((folder) => !(item?.isFolder && folder.uuid === item.uuid));

  return (
    <Dialog open={item !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="truncate pr-8">Move "{item?.name}"</DialogTitle>
          <DialogDescription>Choose the destination folder.</DialogDescription>
        </DialogHeader>

        <nav className="flex flex-wrap items-center gap-1 text-sm">
          <button type="button" className="flex items-center gap-1 hover:underline" onClick={() => setFolderUuid("")}>
            <Home className="h-4 w-4" />
            Home
          </button>
          {data?.path.map((folder) => (
            <span key={folder.uuid} className="flex items-center gap-1">
              <ChevronRight className="h-4 w-4 text-gray-400" />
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
            <p className="p-4 text-sm text-gray-500">No sub-folder here.</p>
          ) : (
            folders.map((folder) => (
              <button
                key={folder.uuid}
                type="button"
                onClick={() => setFolderUuid(folder.uuid)}
                className="flex w-full items-center gap-2 border-b px-3 py-2 text-left last:border-b-0 hover:bg-gray-50"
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
            Cancel
          </Button>
          <Button onClick={() => onConfirm(folderUuid)} disabled={isPending || folderUuid === startFolderUuid}>
            {isPending ? "Moving..." : "Move here"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
