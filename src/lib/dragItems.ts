// Files and folders dragged inside the page (to move them), told apart from files
// dragged from the computer (to upload them)
const MIME = "application/x-doc-manager-items";

export interface DraggedItem {
  uuid: string;
  name: string;
  isFolder: boolean;
}

export function setDraggedItems(event: React.DragEvent, items: DraggedItem[]) {
  event.dataTransfer.setData(MIME, JSON.stringify(items));
  event.dataTransfer.effectAllowed = "move";
}

export function hasDraggedItems(event: React.DragEvent): boolean {
  return event.dataTransfer.types.includes(MIME);
}

export function readDraggedItems(event: React.DragEvent): DraggedItem[] {
  try {
    return JSON.parse(event.dataTransfer.getData(MIME)) as DraggedItem[];
  } catch {
    return [];
  }
}

// Files from the computer (not items of the page)
export function hasExternalFiles(event: React.DragEvent): boolean {
  return event.dataTransfer.types.includes("Files") && !hasDraggedItems(event);
}

/**
 * Whether items in `startFolderUuid` ("" for the root, null when they are in different
 * folders) can be moved to `folderUuid`: moving them where they already are is pointless.
 */
export function canMoveTo(folderUuid: string, startFolderUuid: string | null): boolean {
  return startFolderUuid === null || folderUuid !== startFolderUuid;
}
