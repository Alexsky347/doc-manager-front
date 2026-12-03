import { useFolderDropTarget } from "@/hooks/useFolderDropTarget";
import { setDraggedItems } from "@/lib/dragItems";
import { formatDate, formatFileSize, formatRelativeDate } from "@/services/fileService";
import type { FileData, FolderData } from "@/types/file";
import { Download, Folder, RotateCcw, Trash2 } from "lucide-react";
import { FileName } from "./FileName";
import { FileThumbnail } from "./FileThumbnail";
import { FileMenu, FolderMenu, type FileActions, type FolderActions, type ItemInteractions } from "./ItemMenus";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";

interface ItemListProps {
  readonly folders: FolderData[];
  readonly files: FileData[];
  readonly fileActions: FileActions;
  readonly folderActions: FolderActions;
  readonly interactions?: ItemInteractions;
  readonly isDeleting: (uuid: string) => boolean;
}

const ROW = "flex items-center gap-3 border-b px-3 py-2 last:border-b-0";

function Dates({ timestamp, deletedAt }: Readonly<{ timestamp: number; deletedAt: number }>) {
  const { t } = useTranslation();
  const shown = deletedAt > 0 ? deletedAt : timestamp;
  return (
    <span title={formatDate(shown)}>
      {deletedAt > 0 ? t("card.deletedAgo", { when: formatRelativeDate(shown) }) : formatRelativeDate(shown)}
    </span>
  );
}

function SelectBox({
  name,
  checked,
  onChange,
}: Readonly<{ name: string; checked: boolean; onChange: () => void }>) {
  const { t } = useTranslation();
  return (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={t("selection.select", { name })}
      className="h-4 w-4 shrink-0 accent-primary"
    />
  );
}

function FolderRow({
  folder,
  actions,
  interactions,
}: Readonly<{ folder: FolderData; actions: FolderActions; interactions?: ItemInteractions }>) {
  const { t } = useTranslation();
  const inTrash = folder.deleted_at > 0;
  const item = { uuid: folder.uuid, name: folder.name, isFolder: true };
  const selectable = interactions !== undefined && !inTrash;
  const selected = selectable && (interactions?.isSelected(folder.uuid) ?? false);
  const { isOver, dropProps } = useFolderDropTarget(folder.uuid, (target, items) =>
    interactions?.onDropItems(target, items),
  );

  return (
    <div
      className={`${ROW} ${selected ? "bg-primary/5" : ""} ${isOver ? "bg-amber-500/15" : ""}`}
      draggable={selectable}
      onDragStart={(event) => interactions && setDraggedItems(event, interactions.dragPayload(item))}
      {...(selectable ? dropProps : {})}
    >
      {selectable && (
        <SelectBox name={folder.name} checked={selected} onChange={() => interactions?.onToggleSelect(item)} />
      )}
      <Folder className="h-6 w-6 shrink-0 text-amber-500" aria-hidden="true" />
      <button
        type="button"
        disabled={inTrash}
        onClick={() => actions.onOpen(folder)}
        title={folder.name}
        className="min-w-0 flex-1 truncate text-left font-medium hover:underline disabled:no-underline"
      >
        {folder.name}
      </button>
      <span className="hidden w-24 text-right text-sm text-muted-foreground sm:block">—</span>
      <span className="hidden w-36 text-sm text-muted-foreground sm:block">
        <Dates timestamp={folder.created_at} deletedAt={folder.deleted_at} />
      </span>
      <div className="flex w-auto shrink-0 justify-end gap-2 sm:w-40">
        {inTrash ? (
          <>
            <Button variant="outline" size="sm" onClick={() => actions.onRestore(folder.uuid)} title={t("common.restore")} aria-label={t("common.restore")}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button variant="destructive" size="sm" onClick={() => actions.onPurge(folder.uuid)} title={t("common.deleteForGood")} aria-label={t("common.deleteForGood")}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <FolderMenu folder={folder} actions={actions} />
        )}
      </div>
    </div>
  );
}

function FileRow({
  file,
  actions,
  interactions,
  isDeleting,
}: Readonly<{ file: FileData; actions: FileActions; interactions?: ItemInteractions; isDeleting: boolean }>) {
  const { t } = useTranslation();
  const inTrash = file.deleted_at > 0;
  const item = { uuid: file.uuid, name: file.filename, isFolder: false };
  const selectable = interactions !== undefined && !inTrash;
  const selected = selectable && (interactions?.isSelected(file.uuid) ?? false);

  return (
    <div
      className={`${ROW} ${selected ? "bg-primary/5" : ""}`}
      draggable={selectable}
      onDragStart={(event) => interactions && setDraggedItems(event, interactions.dragPayload(item))}
    >
      {selectable && (
        <SelectBox name={file.filename} checked={selected} onChange={() => interactions?.onToggleSelect(item)} />
      )}
      <FileThumbnail
        src={file.thumbnail_url}
        alt=""
        filename={file.filename}
        imageClassName="h-6 w-6 shrink-0 rounded-sm object-cover"
        iconClassName="h-6 w-6 shrink-0"
      />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => actions.onPreview(file)}
          title={file.filename}
          className="w-full text-left font-medium hover:underline"
        >
          <FileName name={file.filename} />
        </button>
        <p className="text-xs text-muted-foreground sm:hidden">
          {formatFileSize(file.size)} · <Dates timestamp={file.last_modified} deletedAt={file.deleted_at} />
        </p>
      </div>
      <span className="hidden w-24 text-right text-sm text-muted-foreground sm:block">{formatFileSize(file.size)}</span>
      <span className="hidden w-36 text-sm text-muted-foreground sm:block">
        <Dates timestamp={file.last_modified} deletedAt={file.deleted_at} />
      </span>
      <div className="flex w-auto shrink-0 justify-end gap-2 sm:w-40">
        {inTrash ? (
          <>
            <Button variant="outline" size="sm" onClick={() => actions.onRestore(file.uuid)} title={t("common.restore")} aria-label={t("common.restore")}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={isDeleting}
              onClick={() => actions.onPurge(file.uuid)}
              title={t("common.deleteForGood")}
              aria-label={t("common.deleteForGood")}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => actions.onDownload(file.uuid)}
              title={t("common.download")}
              aria-label={t("common.download")}
              className="hidden sm:inline-flex"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
            </Button>
            <FileMenu file={file} actions={actions} isDeleting={isDeleting} />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Compact view: one row per folder or file. On phones, size and date go under the name.
 */
export function ItemList({ folders, files, fileActions, folderActions, interactions, isDeleting }: Readonly<ItemListProps>) {
  const { t } = useTranslation();
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className={`${ROW} hidden bg-muted text-xs font-medium uppercase text-muted-foreground sm:flex`}>
        <span className="w-6 shrink-0" />
        <span className="flex-1">{t("list.name")}</span>
        <span className="w-24 text-right">{t("list.size")}</span>
        <span className="w-36">{t("list.modified")}</span>
        <span className="w-40" />
      </div>
      {folders.map((folder) => (
        <FolderRow key={folder.uuid} folder={folder} actions={folderActions} interactions={interactions} />
      ))}
      {files.map((file) => (
        <FileRow
          key={file.uuid}
          file={file}
          actions={fileActions}
          interactions={interactions}
          isDeleting={isDeleting(file.uuid)}
        />
      ))}
    </div>
  );
}
