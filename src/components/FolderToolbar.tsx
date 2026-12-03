import { DropCrumb } from "@/components/DropCrumb";
import { Button } from "@/components/ui/button";
import type { DraggedItem } from "@/lib/dragItems";
import { SORT_ORDERS, type SortOrder, type ViewMode } from "@/lib/fileFilters";
import type { FolderData } from "@/types/file";
import { ArrowUpDown, ChevronRight, FolderPlus, Home, LayoutGrid, List } from "lucide-react";
import { useTranslation } from "react-i18next";

interface FolderToolbarProps {
  // null: not browsing folders (search, filters), no breadcrumb nor "New folder"
  readonly path: FolderData[] | null;
  readonly currentFolderUuid: string;
  readonly onOpenFolder: (uuid: string) => void;
  readonly onDropItems: (folderUuid: string, items: DraggedItem[]) => void;
  readonly sort: SortOrder;
  readonly onSortChange: (sort: SortOrder) => void;
  readonly viewMode: ViewMode;
  readonly onViewModeChange: (mode: ViewMode) => void;
  readonly onNewFolder: () => void;
}

/**
 * Breadcrumb of the folder being browsed, sort order, view mode and "New folder".
 */
export function FolderToolbar({
  path,
  currentFolderUuid,
  onOpenFolder,
  onDropItems,
  sort,
  onSortChange,
  viewMode,
  onViewModeChange,
  onNewFolder,
}: Readonly<FolderToolbarProps>) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
      {path ? (
        <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label={t("toolbar.folderPath")}>
          <DropCrumb
            folderUuid=""
            onOpen={() => onOpenFolder("")}
            onDropItems={onDropItems}
            className={`flex items-center gap-1 ${currentFolderUuid ? "" : "font-semibold"}`}
            current={!currentFolderUuid}
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            {t("common.home")}
          </DropCrumb>
          {path.map((folder, index) => (
            <span key={folder.uuid} className="flex items-center gap-1">
              <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <DropCrumb
                folderUuid={folder.uuid}
                onOpen={() => onOpenFolder(folder.uuid)}
                onDropItems={onDropItems}
                className={index === path.length - 1 ? "font-semibold" : ""}
                current={index === path.length - 1}
              >
                {folder.name}
              </DropCrumb>
            </span>
          ))}
        </nav>
      ) : (
        <span />
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{t("toolbar.sortBy")}</span>
          <select
            value={sort}
            onChange={(event) => onSortChange(event.target.value as SortOrder)}
            className="h-9 rounded-md border bg-card px-2 text-sm"
          >
            {SORT_ORDERS.map((order) => (
              <option key={order} value={order}>
                {t(`sort.${order}`)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex rounded-md border" role="group" aria-label={t("toolbar.view")}>
          <Button
            variant={viewMode === "grid" ? "default" : "ghost"}
            size="sm"
            onClick={() => onViewModeChange("grid")}
            aria-label={t("toolbar.grid")}
            aria-pressed={viewMode === "grid"}
            className="rounded-r-none"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant={viewMode === "list" ? "default" : "ghost"}
            size="sm"
            onClick={() => onViewModeChange("list")}
            aria-label={t("toolbar.list")}
            aria-pressed={viewMode === "list"}
            className="rounded-l-none"
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        {path && (
          <Button variant="outline" size="sm" onClick={onNewFolder}>
            <FolderPlus className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("toolbar.newFolder")}
          </Button>
        )}
      </div>
    </div>
  );
}
