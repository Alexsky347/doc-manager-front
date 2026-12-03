import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { splitExtension } from "@/lib/fileNames";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface RenameDialogProps {
  readonly open: boolean;
  readonly currentFilename: string;
  readonly onConfirm: (newFilename: string) => void;
  readonly onCancel: () => void;
  readonly isRenaming?: boolean;
}

export function RenameDialog({
  open,
  currentFilename,
  onConfirm,
  onCancel,
  isRenaming,
}: Readonly<RenameDialogProps>) {
  const { t } = useTranslation();
  const { name: initialName, extension } = splitExtension(currentFilename);
  const [newName, setNewName] = useState(initialName);
  // The field starts again from the file's name each time the dialog opens for a file
  const [shownFor, setShownFor] = useState(currentFilename);
  if (currentFilename !== shownFor) {
    setShownFor(currentFilename);
    setNewName(initialName);
  }

  const trimmedName = newName.trim();
  const canConfirm = !isRenaming && trimmedName !== "" && trimmedName !== initialName;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (canConfirm) {
      onConfirm(trimmedName + extension);
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && !isRenaming) {
      onCancel();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{t("rename.title")}</DialogTitle>
            <DialogDescription>
              {extension ? t("rename.description", { extension }) : t("rename.descriptionNoExtension")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="filename">
                {t("rename.label")}{extension && <span className="text-muted-foreground ml-1">({extension})</span>}
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id="filename"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  disabled={isRenaming}
                  autoFocus
                  className="flex-1"
                />
                {extension && (
                  <span className="text-sm text-muted-foreground font-medium px-2" aria-hidden="true">
                    {extension}
                  </span>
                )}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isRenaming}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={!canConfirm}>
              {isRenaming ? t("rename.renaming") : t("common.rename")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
