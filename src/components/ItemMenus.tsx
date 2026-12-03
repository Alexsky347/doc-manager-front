import type { DraggedItem } from "@/lib/dragItems";
import type { FileData, FolderData } from "@/types/file";
import { Download, Eye, FolderInput, MoreHorizontal, Pencil, Share2, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

// What can be done to a file, shared by its card and its row in the list view
export interface FileActions {
  readonly onDelete: (file: FileData) => void;
  readonly onDownload: (uuid: string) => void;
  readonly onPreview: (file: FileData) => void;
  readonly onRename: (uuid: string, currentFilename: string) => void;
  readonly onMove: (file: FileData) => void;
  readonly onShare: (file: FileData) => void;
  readonly onRestore: (uuid: string) => void;
  readonly onPurge: (uuid: string) => void;
}

export interface FolderActions {
  readonly onOpen: (folder: FolderData) => void;
  readonly onRename: (folder: FolderData) => void;
  readonly onMove: (folder: FolderData) => void;
  readonly onDelete: (folder: FolderData) => void;
  readonly onRestore: (uuid: string) => void;
  readonly onPurge: (uuid: string) => void;
}

function MenuTrigger({ label }: Readonly<{ label: string }>) {
  return (
    <DropdownMenuTrigger asChild>
      <Button variant="outline" size="sm" title="More actions" aria-label={`More actions for ${label}`}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
    </DropdownMenuTrigger>
  );
}

/**
 * Less frequent actions of a file, with their names.
 */
export function FileMenu({
  file,
  actions,
  isDeleting,
}: Readonly<{ file: FileData; actions: FileActions; isDeleting?: boolean }>) {
  return (
    <DropdownMenu>
      <MenuTrigger label={file.filename} />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => actions.onDownload(file.uuid)}>
          <Download />
          Download
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onPreview(file)}>
          <Eye />
          Preview
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onShare(file)}>
          <Share2 />
          Share
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onRename(file.uuid, file.filename)}>
          <Pencil />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onMove(file)}>
          <FolderInput />
          Move
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive disabled={isDeleting} onSelect={() => actions.onDelete(file)}>
          <Trash2 />
          Move to the trash
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function FolderMenu({ folder, actions }: Readonly<{ folder: FolderData; actions: FolderActions }>) {
  return (
    <DropdownMenu>
      <MenuTrigger label={folder.name} />
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => actions.onRename(folder)}>
          <Pencil />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => actions.onMove(folder)}>
          <FolderInput />
          Move
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => actions.onDelete(folder)}>
          <Trash2 />
          Move to the trash
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Selection and drag and drop, shared by cards and rows. Items in the trash use none of them.
export interface ItemInteractions {
  readonly isSelected: (uuid: string) => boolean;
  readonly onToggleSelect: (item: DraggedItem) => void;
  // Items carried by a drag that starts on this item: the whole selection when it is part of it
  readonly dragPayload: (item: DraggedItem) => DraggedItem[];
  readonly onDropItems: (folderUuid: string, items: DraggedItem[]) => void;
}
