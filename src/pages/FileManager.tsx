import { DeleteDialog } from "@/components/DeleteDialog";
import { FileCard } from "@/components/FileCard";
import { FileUpload } from "@/components/FileUpload";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { fileApi } from "@/services/fileService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Image as ImageIcon, LogOut, Upload } from "lucide-react";
import { useState } from "react";

type FileFilter = "all" | "images" | "documents";

export default function FileManager() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingFileUuid, setDeletingFileUuid] = useState<string | null>(null);
  const [fileFilter, setFileFilter] = useState<FileFilter>("all");
  const queryClient = useQueryClient();
  const { logout } = useAuth();

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["files"],
    queryFn: fileApi.listFiles,
  });

  const uploadMutation = useMutation({
    mutationFn: fileApi.uploadFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: fileApi.deleteFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      setDeleteDialogOpen(false);
      setDeletingFileUuid(null);
    },
  });

  const handleFilesSelected = async (selectedFiles: File[]) => {
    for (const file of selectedFiles) {
      await uploadMutation.mutateAsync(file);
    }
    setUploadOpen(false);
  };

  const handleDelete = (uuid: string) => {
    setDeletingFileUuid(uuid);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (deletingFileUuid) {
      deleteMutation.mutate(deletingFileUuid);
    }
  };

  const handleDownload = (fileUrl: string, filename: string) => {
    fileApi.downloadFile(fileUrl, filename);
  };

  const isImageFile = (filename: string): boolean => {
    const ext = filename.split(".").pop()?.toLowerCase();
    return ["jpg", "jpeg", "png", "gif", "svg", "webp", "bmp"].includes(ext || "");
  };

  const isDocumentFile = (filename: string): boolean => {
    const ext = filename.split(".").pop()?.toLowerCase();
    return ["pdf", "doc", "docx", "txt", "xls", "xlsx", "ppt", "pptx"].includes(ext || "");
  };

  const filteredFiles = files.filter((file) => {
    if (fileFilter === "all") return true;
    if (fileFilter === "images") return isImageFile(file.filename);
    if (fileFilter === "documents") return isDocumentFile(file.filename);
    return true;
  });

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-96 bg-muted animate-pulse rounded-lg" />
          ))}
        </div>
      );
    }

    if (files.length === 0) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">No files yet</p>
          <Button onClick={() => setUploadOpen(true)} size="lg">
            <Upload className="mr-2 h-5 w-5" />
            Upload Your First File
          </Button>
        </div>
      );
    }

    if (filteredFiles.length === 0) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">
            No {fileFilter === "all" ? "" : fileFilter} found
          </p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredFiles.map((file) => (
          <FileCard
            key={file.uuid}
            file={file}
            onDelete={handleDelete}
            onDownload={handleDownload}
            isDeleting={deleteMutation.isPending && deletingFileUuid === file.uuid}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2">File Manager</h1>
            <p className="text-muted-foreground">
              Manage your documents and files
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setUploadOpen(true)} size="lg">
              <Upload className="mr-2 h-5 w-5" />
              Upload Files
            </Button>
            <Button onClick={logout} size="lg" variant="outline">
              <LogOut className="mr-2 h-5 w-5" />
              Logout
            </Button>
          </div>
        </div>

        {/* Filter buttons */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={fileFilter === "all" ? "default" : "outline"}
            onClick={() => setFileFilter("all")}
            size="sm"
          >
            All Files ({files.length})
          </Button>
          <Button
            variant={fileFilter === "images" ? "default" : "outline"}
            onClick={() => setFileFilter("images")}
            size="sm"
          >
            <ImageIcon className="mr-2 h-4 w-4" />
            Images ({files.filter((f) => isImageFile(f.filename)).length})
          </Button>
          <Button
            variant={fileFilter === "documents" ? "default" : "outline"}
            onClick={() => setFileFilter("documents")}
            size="sm"
          >
            <FileText className="mr-2 h-4 w-4" />
            Documents ({files.filter((f) => isDocumentFile(f.filename)).length})
          </Button>
        </div>

        {/* Upload area */}
        {uploadOpen && (
          <div className="mb-8">
            <FileUpload
              onFilesSelected={handleFilesSelected}
              disabled={uploadMutation.isPending}
            />
            {uploadMutation.isPending && (
              <p className="text-center mt-4 text-sm text-muted-foreground">
                Uploading files...
              </p>
            )}
          </div>
        )}

        {renderContent()}
      </div>

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
