import { formatDate, formatFileSize, getFileIcon, isImageFile } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { Download, Pencil, Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";

interface FileCardProps {
  readonly file: FileData;
  readonly onDelete: (uuid: string) => void;
  readonly onDownload: (fileUrl: string, filename: string) => void;
  readonly onRename: (uuid: string, currentFilename: string) => void;
  readonly isDeleting?: boolean;
}

export function FileCard({
  file,
  onDelete,
  onDownload,
  onRename,
  isDeleting,
}: Readonly<FileCardProps>) {
  const isImage = isImageFile(file.filename);

  return (
    <Card className="overflow-hidden hover:shadow-lg transition-shadow">
      <CardHeader className="p-4">
        <CardTitle className="text-lg truncate" title={file.filename}>
          {file.filename}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="aspect-video bg-gray-100 rounded-md flex items-center justify-center mb-3 overflow-hidden">
          {isImage ? (
            <img
              src={`${file.file_url}?t=${file.last_modified}`}
              alt={file.filename}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="text-6xl">{getFileIcon(file.filename)}</span>
          )}
        </div>
        <div className="text-sm text-gray-600 space-y-1">
          <p>
            <span className="font-medium">Size:</span> {formatFileSize(file.size)}
          </p>
          <p>
            <span className="font-medium">Modified:</span> {formatDate(file.last_modified)}
          </p>
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDownload(file.file_url, file.filename)}
        >
          <Download className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onRename(file.uuid, file.filename)}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => onDelete(file.uuid)}
          disabled={isDeleting}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
