import { formatDate } from "@/services/fileService";
import type { FolderData } from "@/types/file";
import { Folder, FolderInput, FolderOpen, MoreHorizontal, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardFooter } from "./ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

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
            <Button variant="outline" size="sm" onClick={() => onOpen(folder)} title="Open">
              <FolderOpen className="mr-2 h-4 w-4" />
              Open
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" title="More actions" aria-label={`More actions for ${folder.name}`}>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onRename(folder)}>
                  <Pencil />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMove(folder)}>
                  <FolderInput />
                  Move
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive onSelect={() => onDelete(folder)}>
                  <Trash2 />
                  Move to the trash
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </CardFooter>
    </Card>
  );
}
