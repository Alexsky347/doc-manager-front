import { DeleteDialog } from "@/components/DeleteDialog";
import { FileCard } from "@/components/FileCard";
import { FileUpload } from "@/components/FileUpload";
import { RenameDialog } from "@/components/RenameDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { fileApi } from "@/services/fileService";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Image as ImageIcon, LogOut, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const useIsMobile = () => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return isMobile;
};

const useScrollDirection = () => {
  const [showHeader, setShowHeader] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      // Always show at the very top
      if (currentScrollY < 50) {
        setShowHeader(true);
      } 
      // Show when scrolling up
      else if (currentScrollY < lastScrollY) {
        setShowHeader(true);
      } 
      // Hide when scrolling down past threshold
      else if (currentScrollY > lastScrollY && currentScrollY > 150) {
        setShowHeader(false);
      }
      
      setLastScrollY(currentScrollY);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  return showHeader;
};

type FileFilter = "all" | "images" | "documents";

export default function FileManager() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingFileUuid, setDeletingFileUuid] = useState<string | null>(null);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renamingFile, setRenamingFile] = useState<{ uuid: string; filename: string } | null>(null);
  const [fileFilter, setFileFilter] = useState<FileFilter>("all");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const showHeader = useScrollDirection();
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

  const renameMutation = useMutation({
    mutationFn: ({ uuid, newFilename }: { uuid: string; newFilename: string }) =>
      fileApi.renameFile(uuid, newFilename),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      setRenameDialogOpen(false);
      setRenamingFile(null);
    },
  });

  const handleFilesSelected = async (selectedFiles: File[]) => {
    for (const file of selectedFiles) {
      await uploadMutation.mutateAsync(file);
    }
    setUploadOpen(false);
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      for (const file of selectedFiles) {
        await uploadMutation.mutateAsync(file);
      }
    }
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUploadClick = () => {
    if (isMobile) {
      fileInputRef.current?.click();
    } else {
      setUploadOpen(true);
    }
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

  const handleRename = (uuid: string, currentFilename: string) => {
    setRenamingFile({ uuid, filename: currentFilename });
    setRenameDialogOpen(true);
  };

  const handleConfirmRename = (newFilename: string) => {
    if (renamingFile) {
      renameMutation.mutate({ uuid: renamingFile.uuid, newFilename });
    }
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
          <Button onClick={handleUploadClick} size="lg" disabled={uploadMutation.isPending}>
            <Upload className="mr-2 h-5 w-5" />
            {uploadMutation.isPending ? "Uploading..." : "Upload Your First File"}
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
            onRename={handleRename}
            isDeleting={deleteMutation.isPending && deletingFileUuid === file.uuid}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background w-full overflow-x-hidden">
      {/* Fixed Header */}
      <div className={`fixed top-0 left-0 right-0 z-50 bg-background/95 backdrop-blur-sm border-b shadow-sm transition-transform duration-300 ${
        showHeader ? "translate-y-0" : "-translate-y-full"
      }`}>
        <div className="container mx-auto px-4 py-4 max-w-full lg:max-w-[80%]">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <div>
              <h1 className="text-2xl md:text-4xl font-bold mb-2">File Manager</h1>
              <p className="text-muted-foreground text-sm md:text-base">
                Manage your documents and files
              </p>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Button onClick={handleUploadClick} size="lg" disabled={uploadMutation.isPending} className="flex-1 md:flex-initial">
                <Upload className="mr-2 h-5 w-5" />
                {uploadMutation.isPending ? "Uploading..." : "Upload Files"}
              </Button>
              <Button onClick={logout} size="lg" variant="outline" className="flex-1 md:flex-initial">
                <LogOut className="mr-2 h-5 w-5" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Spacer for fixed header */}
      <div className="h-32 md:h-36"></div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-full lg:max-w-[80%]">

        {/* Filter buttons */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <Button
            variant={fileFilter === "all" ? "default" : "outline"}
            onClick={() => setFileFilter("all")}
            size="sm"
            className="whitespace-nowrap"
          >
            All Files ({files.length})
          </Button>
          <Button
            variant={fileFilter === "images" ? "default" : "outline"}
            onClick={() => setFileFilter("images")}
            size="sm"
            className="whitespace-nowrap"
          >
            <ImageIcon className="mr-2 h-4 w-4" />
            Images ({files.filter((f) => isImageFile(f.filename)).length})
          </Button>
          <Button
            variant={fileFilter === "documents" ? "default" : "outline"}
            onClick={() => setFileFilter("documents")}
            size="sm"
            className="whitespace-nowrap"
          >
            <FileText className="mr-2 h-4 w-4" />
            Documents ({files.filter((f) => isDocumentFile(f.filename)).length})
          </Button>
        </div>

        {/* Hidden file input for mobile */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
          disabled={uploadMutation.isPending}
        />

        {/* Upload area for desktop */}
        {uploadOpen && !isMobile && (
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

      <RenameDialog
        open={renameDialogOpen}
        currentFilename={renamingFile?.filename || ""}
        onConfirm={handleConfirmRename}
        onCancel={() => {
          setRenameDialogOpen(false);
          setRenamingFile(null);
        }}
        isRenaming={renameMutation.isPending}
      />
    </div>
  );
}
