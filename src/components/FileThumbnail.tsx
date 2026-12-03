import { useState } from "react";
import { FileTypeIcon } from "./FileTypeIcon";

interface FileThumbnailProps {
  readonly src: string;
  readonly alt: string;
  readonly filename: string;
  readonly imageClassName?: string;
  readonly iconClassName?: string;
}

/**
 * Picture of a file, or the icon of its type when there is none or it cannot be loaded
 * (presigned URL expired, thumbnail deleted meanwhile).
 */
export function FileThumbnail({ src, alt, filename, imageClassName, iconClassName }: Readonly<FileThumbnailProps>) {
  // Remembered per URL: a new URL (list refreshed) gets a new chance
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) {
    return <FileTypeIcon filename={filename} className={iconClassName} />;
  }
  return <img src={src} alt={alt} loading="lazy" className={imageClassName} onError={() => setFailedSrc(src)} />;
}
