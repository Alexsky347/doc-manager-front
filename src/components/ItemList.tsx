import { formatDate, formatFileSize, formatRelativeDate } from "@/services/fileService";
import type { FileData, FolderData } from "@/types/file";
import { Download, Folder, RotateCcw, Trash2 } from "lucide-react";
import { FileName } from "./FileName";
import { FileTypeIcon } from "./FileTypeIcon";
import { FileMenu, FolderMenu, type FileActions, type FolderActions } from "./ItemMenus";
import { Button } from "./ui/button";

interface ItemListProps {
  readonly folders: FolderData[];
  readonly files: FileData[];
  readonly fileActions: FileActions;
  readonly folderActions: FolderActions;
  readonly isDeleting: (uuid: string) => boolean;
}

const ROW = "flex items-center gap-3 border-b px-3 py-2 last:border-b-0";

function Dates({ timestamp, deletedAt }: Readonly<{ timestamp: number; deletedAt: number }>) {
  const shown = deletedAt > 0 ? deletedAt : timestamp;
  return (
    <span title={formatDate(shown)}>
      {deletedAt > 0 ? "Deleted " : ""}
      {formatRelativeDate(shown)}
    </span>
  );
}

/**
 * Compact view: one row per folder or file. On phones, size and date go under the name.
 */
export function ItemList({ folders, files, fileActions, folderActions, isDeleting }: Readonly<ItemListProps>) {
  return (
    <div className="overflow-hidden rounded-lg border bg-white">
      <div className={`${ROW} hidden bg-gray-50 text-xs font-medium uppercase text-gray-500 sm:flex`}>
        <span className="w-6 shrink-0" />
        <span className="flex-1">Name</span>
        <span className="w-24 text-right">Size</span>
        <span className="w-36">Modified</span>
        <span className="w-40" />
      </div>

      {folders.map((folder) => {
        const inTrash = folder.deleted_at > 0;
        return (
          <div key={folder.uuid} className={ROW}>
            <Folder className="h-6 w-6 shrink-0 text-amber-500" aria-hidden="true" />
            <button
              type="button"
              disabled={inTrash}
              onClick={() => folderActions.onOpen(folder)}
              title={folder.name}
              className="min-w-0 flex-1 truncate text-left font-medium hover:underline disabled:no-underline"
            >
              {folder.name}
            </button>
            <span className="hidden w-24 text-right text-sm text-gray-500 sm:block">—</span>
            <span className="hidden w-36 text-sm text-gray-500 sm:block">
              <Dates timestamp={folder.created_at} deletedAt={folder.deleted_at} />
            </span>
            <div className="flex w-auto shrink-0 justify-end gap-2 sm:w-40">
              {inTrash ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => folderActions.onRestore(folder.uuid)} title="Restore">
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => folderActions.onPurge(folder.uuid)} title="Delete for good">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <FolderMenu folder={folder} actions={folderActions} />
              )}
            </div>
          </div>
        );
      })}

      {files.map((file) => {
        const inTrash = file.deleted_at > 0;
        return (
          <div key={file.uuid} className={ROW}>
            <FileTypeIcon filename={file.filename} className="h-6 w-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => fileActions.onPreview(file)}
                title={file.filename}
                className="w-full text-left font-medium hover:underline"
              >
                <FileName name={file.filename} />
              </button>
              <p className="text-xs text-gray-500 sm:hidden">
                {formatFileSize(file.size)} · <Dates timestamp={file.last_modified} deletedAt={file.deleted_at} />
              </p>
            </div>
            <span className="hidden w-24 text-right text-sm text-gray-500 sm:block">{formatFileSize(file.size)}</span>
            <span className="hidden w-36 text-sm text-gray-500 sm:block">
              <Dates timestamp={file.last_modified} deletedAt={file.deleted_at} />
            </span>
            <div className="flex w-auto shrink-0 justify-end gap-2 sm:w-40">
              {inTrash ? (
                <>
                  <Button variant="outline" size="sm" onClick={() => fileActions.onRestore(file.uuid)} title="Restore">
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={isDeleting(file.uuid)}
                    onClick={() => fileActions.onPurge(file.uuid)}
                    title="Delete for good"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileActions.onDownload(file.uuid)}
                    title="Download"
                    className="hidden sm:inline-flex"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <FileMenu file={file} actions={fileActions} isDeleting={isDeleting(file.uuid)} />
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
