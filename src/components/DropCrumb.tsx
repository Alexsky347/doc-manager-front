import { useFolderDropTarget } from "@/hooks/useFolderDropTarget";
import type { DraggedItem } from "@/lib/dragItems";
import type { ReactNode } from "react";

interface DropCrumbProps {
  // "" for the root
  readonly folderUuid: string;
  readonly onOpen: () => void;
  readonly onDropItems: (folderUuid: string, items: DraggedItem[]) => void;
  readonly className?: string;
  // The folder being shown
  readonly current?: boolean;
  readonly children: ReactNode;
}

/**
 * Breadcrumb entry: opens its folder, and accepts items dropped onto it (moves them there).
 */
export function DropCrumb({ folderUuid, onOpen, onDropItems, className, current, children }: Readonly<DropCrumbProps>) {
  const { isOver, dropProps } = useFolderDropTarget(folderUuid, onDropItems);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={current ? "location" : undefined}
      className={`rounded px-1 hover:underline ${isOver ? "bg-amber-500/20 ring-1 ring-amber-500" : ""} ${className ?? ""}`}
      {...dropProps}
    >
      {children}
    </button>
  );
}
