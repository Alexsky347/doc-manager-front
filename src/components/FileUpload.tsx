import React, { useCallback, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "./ui/button";

interface FileUploadProps {
  readonly onFilesSelected: (files: File[]) => void;
  readonly disabled?: boolean;
}

/**
 * Drop zone for files, with a button to pick them: the button is the control for keyboard
 * and screen reader users, the zone only catches drops and mouse clicks.
 */
export function FileUpload({ onFilesSelected, disabled }: Readonly<FileUploadProps>) {
  const { t } = useTranslation();
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    if (!disabled) {
      inputRef.current?.click();
    }
  };

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) {
      setIsDragging(true);
    }
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (disabled) {
        return;
      }

      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        onFilesSelected(files);
      }
    },
    [disabled, onFilesSelected],
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) {
        onFilesSelected(files);
      }
      // Reset input
      e.target.value = "";
    },
    [onFilesSelected],
  );

  return (
    // Clicking the zone is a mouse convenience only: the button below is the accessible control
    <div
      onClick={openPicker}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className={`
        border-2 border-dashed rounded-lg p-8 text-center transition-colors
        ${isDragging ? "border-primary bg-primary/5" : "border-input hover:border-muted-foreground"}
        ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
      `}
    >
      <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" aria-hidden="true" />
      <p className="text-muted-foreground mb-4">
        {t("upload.dropHere")}
      </p>
      <Button
        type="button"
        onClick={(event) => {
          // The zone would open the picker a second time
          event.stopPropagation();
          openPicker();
        }}
        disabled={disabled}
      >
        {t("upload.select")}
      </Button>
      <input
        ref={inputRef}
        type="file"
        multiple
        onChange={handleFileInput}
        className="hidden"
        disabled={disabled}
      />
    </div>
  );
}
