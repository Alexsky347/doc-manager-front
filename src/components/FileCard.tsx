import { formatDate, formatFileSize, getFileIcon, isImageFile } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { Download, Eye, FolderInput, MoreHorizontal, Pencil, RotateCcw, Share2, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface FileCardProps {
  readonly file: FileData;
  readonly onDelete: (file: FileData) => void;
  readonly onDownload: (uuid: string) => void;
  readonly onPreview: (file: FileData) => void;
  readonly onRename: (uuid: string, currentFilename: string) => void;
  readonly onMove: (file: FileData) => void;
  readonly onShare: (file: FileData) => void;
  readonly onRestore: (uuid: string) => void;
  readonly onPurge: (uuid: string) => void;
  readonly isDeleting?: boolean;
}

export function FileCard({
  file,
  onDelete,
  onDownload,
  onPreview,
  onRename,
  onMove,
  onShare,
  onRestore,
  onPurge,
  isDeleting,
}: Readonly<FileCardProps>) {
  const isImage = isImageFile(file.filename);
  const inTrash = file.deleted_at > 0;

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardHeader className="p-4">
        <CardTitle className="text-lg truncate" title={file.filename}>
          <button
            type="button"
            className="max-w-full truncate text-left hover:underline"
            onClick={() => onPreview(file)}
          >
            {file.filename}
          </button>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <button
          type="button"
          title="Preview"
          onClick={() => onPreview(file)}
          className="aspect-video w-full bg-gray-100 rounded-md flex items-center justify-center mb-3 overflow-hidden cursor-zoom-in"
        >
          {isImage ? (
            <img
              src={file.file_url}
              alt={file.filename}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="text-6xl">{getFileIcon(file.filename)}</span>
          )}
        </button>
        <div className="text-sm text-gray-600 space-y-1">
          <p>
            <span className="font-medium">Size:</span> {formatFileSize(file.size)}
          </p>
          <p>
            <span className="font-medium">Modified:</span> {formatDate(file.last_modified)}
          </p>
          {inTrash && (
            <p>
              <span className="font-medium">Deleted:</span> {formatDate(file.deleted_at)}
            </p>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex flex-wrap gap-2">
        {inTrash ? (
          <>
            <Button variant="outline" size="sm" onClick={() => onRestore(file.uuid)} title="Restore">
              <RotateCcw className="mr-2 h-4 w-4" />
              Restore
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => onPurge(file.uuid)}
              disabled={isDeleting}
              title="Delete for good"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => onDownload(file.uuid)} title="Download">
              <Download className="mr-2 h-4 w-4" />
              Download
            </Button>
            {/* Less frequent actions, with their names, in a menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" title="More actions" aria-label={`More actions for ${file.filename}`}>
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => onPreview(file)}>
                  <Eye />
                  Preview
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onShare(file)}>
                  <Share2 />
                  Share
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onRename(file.uuid, file.filename)}>
                  <Pencil />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => onMove(file)}>
                  <FolderInput />
                  Move
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem destructive disabled={isDeleting} onSelect={() => onDelete(file)}>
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
