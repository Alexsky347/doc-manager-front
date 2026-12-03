import { Button } from "@/components/ui/button";
import { FolderInput, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface SelectionBarProps {
  readonly count: number;
  readonly isTrashing: boolean;
  readonly onSelectAll: () => void;
  readonly onMove: () => void;
  readonly onTrash: () => void;
  readonly onClear: () => void;
}

/**
 * Actions on the selected items.
 */
export function SelectionBar({ count, isTrashing, onSelectAll, onMove, onTrash, onClear }: Readonly<SelectionBarProps>) {
  const { t } = useTranslation();
  return (
    <div
      className="sticky top-20 z-40 mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2 shadow-md"
      role="toolbar"
      aria-label={t("selection.selected", { count })}
    >
      <span className="px-2 text-sm font-medium" aria-live="polite">
        {t("selection.selected", { count })}
      </span>
      <Button variant="ghost" size="sm" onClick={onSelectAll}>
        {t("selection.selectAll")}
      </Button>
      <Button variant="outline" size="sm" onClick={onMove}>
        <FolderInput className="mr-2 h-4 w-4" aria-hidden="true" />
        {t("common.move")}
      </Button>
      <Button variant="destructive" size="sm" disabled={isTrashing} onClick={onTrash}>
        <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
        {t("common.moveToTrash")}
      </Button>
      <Button variant="ghost" size="sm" onClick={onClear} className="ml-auto" aria-label={t("selection.clear")}>
        <X className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
