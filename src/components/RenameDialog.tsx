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
import { useEffect, useState } from "react";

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
  // Separate filename and extension
  const getNameAndExtension = (filename: string) => {
    const lastDotIndex = filename.lastIndexOf(".");
    if (lastDotIndex === -1 || lastDotIndex === 0) {
      return { name: filename, extension: "" };
    }
    return {
      name: filename.substring(0, lastDotIndex),
      extension: filename.substring(lastDotIndex),
    };
  };

  const { name: initialName, extension } = getNameAndExtension(currentFilename);
  const [newName, setNewName] = useState(initialName);

  // Update the name when the dialog opens with a new file
  useEffect(() => {
    const { name } = getNameAndExtension(currentFilename);
    setNewName(name);
  }, [currentFilename]);

  const handleConfirm = () => {
    const trimmedName = newName.trim();
    if (trimmedName && trimmedName !== initialName) {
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
        <DialogHeader>
          <DialogTitle>Rename File</DialogTitle>
          <DialogDescription>
            Enter a new name for your file. The extension will remain {extension || "unchanged"}.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="filename">
              New filename{extension && <span className="text-muted-foreground ml-1">({extension})</span>}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="filename"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !isRenaming) {
                    handleConfirm();
                  }
                }}
                disabled={isRenaming}
                autoFocus
                className="flex-1"
              />
              {extension && (
                <span className="text-sm text-muted-foreground font-medium px-2">
                  {extension}
                </span>
              )}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onCancel}
            disabled={isRenaming}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={
              isRenaming ||
              !newName.trim() ||
              newName.trim() === initialName
            }
          >
            {isRenaming ? "Renaming..." : "Rename"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
