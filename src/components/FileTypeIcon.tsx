import { cn } from "@/lib/utils";
import {
  File,
  FileArchive,
  FileAudio,
  FileCode,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
  type LucideIcon,
} from "lucide-react";

const ICONS: Array<{ extensions: string[]; icon: LucideIcon; color: string }> = [
  { extensions: ["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg", "avif", "ico", "heic"], icon: FileImage, color: "text-purple-500" },
  { extensions: ["mp4", "m4v", "webm", "mov", "avi", "mkv"], icon: FileVideo, color: "text-pink-500" },
  { extensions: ["mp3", "m4a", "ogg", "oga", "wav", "flac"], icon: FileAudio, color: "text-orange-500" },
  { extensions: ["pdf"], icon: FileText, color: "text-red-500" },
  { extensions: ["doc", "docx", "odt", "rtf", "txt", "md", "log"], icon: FileText, color: "text-blue-500" },
  { extensions: ["xls", "xlsx", "ods", "csv"], icon: FileSpreadsheet, color: "text-green-600" },
  { extensions: ["ppt", "pptx", "odp"], icon: Presentation, color: "text-amber-500" },
  { extensions: ["zip", "rar", "7z", "tar", "gz", "bz2", "xz"], icon: FileArchive, color: "text-yellow-600" },
  { extensions: ["js", "ts", "tsx", "jsx", "java", "py", "json", "xml", "yml", "yaml", "html", "css", "sh"], icon: FileCode, color: "text-slate-600" },
];

interface FileTypeIconProps {
  readonly filename: string;
  readonly className?: string;
}

/**
 * Icon of a file, from its extension.
 */
export function FileTypeIcon({ filename, className }: FileTypeIconProps) {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  const match = ICONS.find((entry) => entry.extensions.includes(extension));
  const Icon = match?.icon ?? File;
  return <Icon className={cn(match?.color ?? "text-muted-foreground", className)} aria-hidden="true" />;
}
