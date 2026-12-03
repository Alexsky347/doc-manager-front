import { formatDate, formatFileSize, formatRelativeDate, isImageFile } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { Download, RotateCcw, Trash2 } from "lucide-react";
import { FileName } from "./FileName";
import { FileTypeIcon } from "./FileTypeIcon";
import { FileMenu, type FileActions, type ItemInteractions } from "./ItemMenus";
import { setDraggedItems } from "@/lib/dragItems";
import { Button } from "./ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";

interface FileCardProps {
  readonly file: FileData;
  readonly actions: FileActions;
  readonly interactions?: ItemInteractions;
  readonly isDeleting?: boolean;
}

export function FileCard({ file, actions, interactions, isDeleting }: Readonly<FileCardProps>) {
  const isImage = isImageFile(file.filename);
  const inTrash = file.deleted_at > 0;
  const item = { uuid: file.uuid, name: file.filename, isFolder: false };
  const selectable = interactions !== undefined && !inTrash;
  const selected = selectable && (interactions?.isSelected(file.uuid) ?? false);

  return (
    <Card
      className={`overflow-hidden hover:shadow-lg transition-shadow ${selected ? "ring-2 ring-primary" : ""}`}
      draggable={selectable}
      onDragStart={(event) => interactions && setDraggedItems(event, interactions.dragPayload(item))}
    >
      <CardHeader className="flex flex-row items-center gap-2 space-y-0 p-4">
        {selectable && (
          <input
            type="checkbox"
            checked={selected}
            onChange={() => interactions?.onToggleSelect(item)}
            aria-label={`Select ${file.filename}`}
            className="h-4 w-4 shrink-0 accent-primary"
          />
        )}
        <CardTitle className="min-w-0 flex-1 text-lg" title={file.filename}>
          <button type="button" className="w-full text-left hover:underline" onClick={() => actions.onPreview(file)}>
            <FileName name={file.filename} />
          </button>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <button
          type="button"
          title="Preview"
          onClick={() => actions.onPreview(file)}
          className="aspect-video w-full bg-muted rounded-md flex items-center justify-center mb-3 overflow-hidden cursor-zoom-in"
        >
          {isImage ? (
            <img src={file.file_url} alt={file.filename} className="w-full h-full object-cover" loading="lazy" />
          ) : (
            <FileTypeIcon filename={file.filename} className="h-16 w-16" />
          )}
        </button>
        <div className="text-sm text-muted-foreground space-y-1">
          <p>
            <span className="font-medium">Size:</span> {formatFileSize(file.size)}
          </p>
          <p>
            <span className="font-medium">Modified:</span>{" "}
            <span title={formatDate(file.last_modified)}>{formatRelativeDate(file.last_modified)}</span>
          </p>
          {inTrash && (
            <p>
              <span className="font-medium">Deleted:</span>{" "}
              <span title={formatDate(file.deleted_at)}>{formatRelativeDate(file.deleted_at)}</span>
            </p>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex flex-wrap gap-2">
        {inTrash ? (
          <>
            <Button variant="outline" size="sm" onClick={() => actions.onRestore(file.uuid)} title="Restore">
              <RotateCcw className="mr-2 h-4 w-4" />
              Restore
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => actions.onPurge(file.uuid)}
              disabled={isDeleting}
              title="Delete for good"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => actions.onDownload(file.uuid)} title="Download">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            <FileMenu file={file} actions={actions} isDeleting={isDeleting} />
          </>
        )}
      </CardFooter>
    </Card>
  );
}
