import { cn } from "@/lib/utils";

interface FileNameProps {
  readonly name: string;
  readonly className?: string;
}

/**
 * A file name that keeps its extension visible: when it does not fit, the part before
 * the extension is cut ("my-long-rep….pdf").
 */
export function FileName({ name, className }: FileNameProps) {
  const dot = name.lastIndexOf(".");
  // No extension, or a name that is only an extension (".env")
  if (dot <= 0) {
    return <span className={cn("block truncate", className)}>{name}</span>;
  }
  return (
    <span className={cn("flex min-w-0", className)}>
      <span className="truncate">{name.slice(0, dot)}</span>
      <span className="shrink-0">{name.slice(dot)}</span>
    </span>
  );
}
