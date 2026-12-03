import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fileApi, formatFileSize, previewKind } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { useQuery } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";

// Text previews only load the beginning of the file
const TEXT_PREVIEW_BYTES = 512 * 1024;

interface PreviewDialogProps {
  readonly file: FileData | null;
  readonly onClose: () => void;
  readonly onDownload: (uuid: string) => void;
}

// Share of undecodable characters above which a file is not shown as text. Text in another
// encoding than UTF-8 (accents in Latin-1...) stays well below it.
const MAX_INVALID_CHAR_RATIO = 0.1;

/**
 * Whether bytes look like text: no NUL byte (always present in images, archives, PDFs...)
 * and few characters that are not valid UTF-8.
 */
function looksLikeText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) {
    return false;
  }
  const text = new TextDecoder("utf-8").decode(bytes);
  const invalid = text.split("\uFFFD").length - 1;
  return text.length === 0 || invalid / text.length <= MAX_INVALID_CHAR_RATIO;
}

// null: the file is not text (binary content under a text extension)
async function loadText(url: string): Promise<string | null> {
  const response = await fetch(url, {
    headers: { Range: `bytes=0-${TEXT_PREVIEW_BYTES - 1}` },
  });
  if (!response.ok) {
    throw new Error(`Failed to load file: ${response.status}`);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  return looksLikeText(bytes) ? new TextDecoder("utf-8").decode(bytes) : null;
}

// Also used by the public share page: only needs a key, a name and a size
export function PreviewBody({
  file,
  url,
}: Readonly<{ file: Pick<FileData, "uuid" | "filename" | "size">; url: string }>) {
  const kind = previewKind(file.filename);
  const text = useQuery({
    queryKey: ["preview-text", file.uuid],
    queryFn: () => loadText(url),
    enabled: kind === "text",
  });

  switch (kind) {
    case "image":
      return (
        <img
          src={url}
          alt={file.filename}
          className="max-h-[75vh] w-full object-contain"
        />
      );
    case "pdf":
      // The browser's own PDF viewer
      return (
        <iframe
          src={url}
          title={file.filename}
          className="h-[75vh] w-full rounded border"
        />
      );
    case "video":
      return (
        <video src={url} controls className="max-h-[75vh] w-full">
          <track kind="captions" />
        </video>
      );
    case "audio":
      return <audio src={url} controls className="w-full" />;
    case "text":
      if (text.isLoading) {
        return <Loader2 className="mx-auto h-8 w-8 animate-spin" />;
      }
      if (text.isError) {
        return <p className="text-red-600">Could not load the file.</p>;
      }
      if (text.data === null) {
        return (
          <p className="text-gray-600">
            This file does not look like text, although its name says so. Download it to open it.
          </p>
        );
      }
      return (
        <>
          <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap break-words rounded bg-gray-50 p-4 text-sm">
            {text.data}
          </pre>
          {file.size > TEXT_PREVIEW_BYTES && (
            <p className="text-sm text-gray-500">
              Only the first {formatFileSize(TEXT_PREVIEW_BYTES)} are shown.
            </p>
          )}
        </>
      );
    default:
      return (
        <p className="text-gray-600">
          No preview for this type of file. Download it to open it.
        </p>
      );
  }
}

export function PreviewDialog({
  file,
  onClose,
  onDownload,
}: Readonly<PreviewDialogProps>) {
  const canPreview = file !== null && previewKind(file.filename) !== null;
  const url = useQuery({
    queryKey: ["preview-url", file?.uuid],
    queryFn: () => fileApi.getPreviewUrl(file!.uuid),
    enabled: canPreview,
    // Presigned URLs live for an hour: refetch well before they expire
    staleTime: 30 * 60 * 1000,
  });

  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl w-[95vw]">
        {file && (
          <>
            <DialogHeader>
              <DialogTitle className="truncate pr-8" title={file.filename}>
                {file.filename}
              </DialogTitle>
              <DialogDescription>{formatFileSize(file.size)}</DialogDescription>
            </DialogHeader>

            <div className="flex min-h-40 flex-col items-center justify-center gap-2">
              {canPreview && url.isLoading && (
                <Loader2 className="h-8 w-8 animate-spin" />
              )}
              {canPreview && url.isError && (
                <p className="text-red-600">Could not load the preview.</p>
              )}
              {(!canPreview || url.data) && (
                <PreviewBody file={file} url={url.data ?? ""} />
              )}
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => onDownload(file.uuid)}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
