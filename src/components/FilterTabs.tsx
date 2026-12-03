import { Button } from "@/components/ui/button";
import { ALL, DOCUMENTS, IMAGES, TRASH, type FileFilter } from "@/lib/fileFilters";
import { FileText, Image as ImageIcon, Trash2, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

interface Counts {
  total: number;
  images: number;
  documents: number;
  trash: number;
}

interface FilterTabsProps {
  readonly filter: FileFilter;
  readonly counts?: Counts;
  readonly onChange: (filter: FileFilter) => void;
  readonly onEmptyTrash: () => void;
}

const TABS: ReadonlyArray<{ filter: FileFilter; label: string; count: keyof Counts; icon?: LucideIcon }> = [
  { filter: ALL, label: "tabs.all", count: "total" },
  { filter: IMAGES, label: "tabs.images", count: "images", icon: ImageIcon },
  { filter: DOCUMENTS, label: "tabs.documents", count: "documents", icon: FileText },
  { filter: TRASH, label: "tabs.trash", count: "trash", icon: Trash2 },
];

/**
 * Category filters and the trash, with their counts.
 */
export function FilterTabs({ filter, counts, onChange, onEmptyTrash }: Readonly<FilterTabsProps>) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-2 mb-6 overflow-x-auto pb-2" role="group" aria-label={t("tabs.label")}>
      {TABS.map(({ filter: value, label, count, icon: Icon }) => (
        <Button
          key={value}
          variant={filter === value ? "default" : "outline"}
          aria-pressed={filter === value}
          onClick={() => onChange(value)}
          size="sm"
          className="whitespace-nowrap"
        >
          {Icon && <Icon className="mr-2 h-4 w-4" aria-hidden="true" />}
          {t(label)} {counts && `(${counts[count]})`}
        </Button>
      ))}
      {filter === TRASH && (counts?.trash ?? 0) > 0 && (
        <Button variant="destructive" onClick={onEmptyTrash} size="sm" className="whitespace-nowrap ml-auto">
          {t("tabs.emptyTrash")}
        </Button>
      )}
    </div>
  );
}
