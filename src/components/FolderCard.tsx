import { useFolderDropTarget } from "@/hooks/useFolderDropTarget";
import { setDraggedItems } from "@/lib/dragItems";
import { formatDate, formatRelativeDate } from "@/services/fileService";
import type { FolderData } from "@/types/file";
import { Folder, FolderOpen, RotateCcw, Trash2 } from "lucide-react";
import { FolderMenu, type FolderActions, type ItemInteractions } from "./ItemMenus";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";
import { Card, CardContent, CardFooter } from "./ui/card";

interface FolderCardProps {
  readonly folder: FolderData;
  readonly actions: FolderActions;
  readonly interactions?: ItemInteractions;
}

export function FolderCard({ folder, actions, interactions }: Readonly<FolderCardProps>) {
  const { t } = useTranslation();
  const inTrash = folder.deleted_at > 0;
  const item = { uuid: folder.uuid, name: folder.name, isFolder: true };
  const selectable = interactions !== undefined && !inTrash;
  const selected = selectable && (interactions?.isSelected(folder.uuid) ?? false);
  const { isOver, dropProps } = useFolderDropTarget(folder.uuid, (target, items) =>
    interactions?.onDropItems(target, items),
  );

  return (
    <Card
      className={`overflow-hidden hover:shadow-lg transition-shadow ${selected ? "ring-2 ring-primary" : ""} ${
        isOver ? "ring-2 ring-amber-500 bg-amber-500/10" : ""
      }`}
      draggable={selectable}
      onDragStart={(event) => interactions && setDraggedItems(event, interactions.dragPayload(item))}
      {...(selectable ? dropProps : {})}
    >
      <CardContent className="flex items-center gap-2 p-4">
        {selectable && (
          <input
            type="checkbox"
            checked={selected}
            onChange={() => interactions?.onToggleSelect(item)}
            aria-label={t("selection.select", { name: folder.name })}
            className="h-4 w-4 shrink-0 accent-primary"
          />
        )}
        <div className="min-w-0 flex-1">
          <button
            type="button"
            title={inTrash ? folder.name : t("card.openFolder", { name: folder.name })}
            disabled={inTrash}
            onClick={() => actions.onOpen(folder)}
            className="flex w-full items-center gap-3 text-left disabled:cursor-default"
          >
            <Folder className="h-10 w-10 shrink-0 text-amber-500" />
            <span className="truncate text-lg font-semibold">{folder.name}</span>
          </button>
          {inTrash && (
            <p className="mt-2 text-sm text-muted-foreground">
              <span className="font-medium">{t("card.deleted")}</span>{" "}
              <span title={formatDate(folder.deleted_at)}>{formatRelativeDate(folder.deleted_at)}</span>
            </p>
          )}
        </div>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex flex-wrap gap-2">
        {inTrash ? (
          <>
            <Button variant="outline" size="sm" onClick={() => actions.onRestore(folder.uuid)} title={t("common.restore")} aria-label={t("common.restore")}>
              <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("common.restore")}
            </Button>
            <Button variant="destructive" size="sm" onClick={() => actions.onPurge(folder.uuid)} title={t("common.deleteForGood")} aria-label={t("common.deleteForGood")}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <Button variant="outline" size="sm" onClick={() => actions.onOpen(folder)} title={t("common.open")} aria-label={t("common.open")}>
              <FolderOpen className="mr-2 h-4 w-4" aria-hidden="true" />
              {t("common.open")}
            </Button>
            <FolderMenu folder={folder} actions={actions} />
          </>
        )}
      </CardFooter>
    </Card>
  );
}
