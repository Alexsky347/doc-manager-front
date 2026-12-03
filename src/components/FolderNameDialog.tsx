import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { useTranslation } from "react-i18next";

interface FolderNameDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly confirmLabel: string;
  readonly initialName?: string;
  readonly error?: string | null;
  readonly isPending?: boolean;
  readonly onConfirm: (name: string) => void;
  readonly onCancel: () => void;
}

export function FolderNameDialog({
  open,
  title,
  confirmLabel,
  initialName = "",
  error,
  isPending,
  onConfirm,
  onCancel,
}: Readonly<FolderNameDialogProps>) {
  const { t } = useTranslation();
  const [name, setName] = useState(initialName);
  // The field starts again from the initial name each time the dialog opens
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setName(initialName);
    }
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim()) {
      onConfirm(name.trim());
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <DialogContent>
        <form onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-4">
            <Label htmlFor="folder-name">{t("dialogs.folderName")}</Label>
            <Input
              id="folder-name"
              value={name}
              autoFocus
              maxLength={255}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "folder-name-error" : undefined}
            />
            {error && (
              <p id="folder-name-error" className="text-sm text-red-600" role="alert">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isPending || !name.trim()}>
              {isPending ? t("common.pleaseWait") : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
