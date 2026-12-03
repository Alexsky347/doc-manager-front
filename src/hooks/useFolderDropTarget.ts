import { hasDraggedItems, readDraggedItems, type DraggedItem } from "@/lib/dragItems";
import { useState } from "react";

/**
 * Makes an element (folder card, row, breadcrumb entry) accept items dragged in the page.
 * Items dropped onto themselves are ignored.
 */
export function useFolderDropTarget(folderUuid: string, onDrop: (folderUuid: string, items: DraggedItem[]) => void) {
  const [isOver, setIsOver] = useState(false);

  return {
    isOver,
    dropProps: {
      onDragOver: (event: React.DragEvent) => {
        if (hasDraggedItems(event)) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          setIsOver(true);
        }
      },
      onDragLeave: () => setIsOver(false),
      onDrop: (event: React.DragEvent) => {
        setIsOver(false);
        if (!hasDraggedItems(event)) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        const items = readDraggedItems(event).filter((item) => item.uuid !== folderUuid);
        if (items.length > 0) {
          onDrop(folderUuid, items);
        }
      },
    },
  };
}
