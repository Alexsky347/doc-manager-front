import { formatDate } from "@/services/fileService";
import type { FolderData } from "@/types/file";
import { Folder, FolderInput, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardFooter } from "./ui/card";

interface FolderCardProps {
  readonly folder: FolderData;
  readonly onOpen: (folder: FolderData) => void;
  readonly onRename: (folder: FolderData) => void;
  readonly onMove: (folder: FolderData) => void;
  readonly onDelete: (folder: FolderData) => void;
  readonly onRestore: (uuid: string) => void;
  readonly onPurge: (uuid: string) => void;
}

export function FolderCard({
  folder,
  onOpen,
  onRename,
  onMove,
  onDelete,
  onRestore,
  onPurge,
}: Readonly<FolderCardProps>) {
  const inTrash = folder.deleted_at > 0;

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardContent className="p-4">
        <button
          type="button"
          title={inTrash ? folder.name : `Open ${folder.name}`}
          disabled={inTrash}
          onClick={() => onOpen(folder)}
          className="flex w-full items-center gap-3 text-left disabled:cursor-default"
        >
          <Folder className="h-10 w-10 shrink-0 text-amber-500" />
          <span className="truncate text-lg font-semibold">{folder.name}</span>
        </button>
        {inTrash && (
          <p className="mt-2 text-sm text-gray-600">
            <span className="font-medium">Deleted:</span> {formatDate(folder.deleted_at)}
          </p>
        )}
      </CardContent>
      <CardFooter className="p-4 pt-0 flex flex-wrap gap-2">
        {inTrash ? (
          <>
            <Button variant="outline" size="sm" onClick={() => onRestore(folder.uuid)} title="Restore">
              <RotateCcw className="mr-2 h-4 w-4" />
              Restore
            </Button>
            <Button variant="destructive" size="sm" onClick={() => onPurge(folder.uuid)} title="Delete for good">
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => onRename(folder)} title="Rename">
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={() => onMove(folder)} title="Move">
              <FolderInput className="h-4 w-4" />
            </Button>
            <Button variant="destructive" size="sm" onClick={() => onDelete(folder)} title="Move to the trash">
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
