import { DeleteDialog } from "@/components/DeleteDialog";
import { FileCard } from "@/components/FileCard";
import { FileUpload } from "@/components/FileUpload";
import { PreviewDialog } from "@/components/PreviewDialog";
import { RenameDialog } from "@/components/RenameDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/useAuth";
import { fileApi } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Image as ImageIcon, Loader2, LogOut, Search, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const ALL = "all";
const IMAGES = "images";
const DOCUMENTS = "documents";
const TRASH = "trash";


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

type FileFilter = typeof ALL | typeof IMAGES | typeof DOCUMENTS | typeof TRASH;

export default function FileManager() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingFileUuid, setDeletingFileUuid] = useState<string | null>(null);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renamingFile, setRenamingFile] = useState<{ uuid: string; filename: string } | null>(null);
  const [previewFile, setPreviewFile] = useState<FileData | null>(null);
  // File to delete for good, from the trash
  const [purgingFileUuid, setPurgingFileUuid] = useState<string | null>(null);
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);
  const [fileFilter, setFileFilter] = useState<FileFilter>(ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const showHeader = useScrollDirection();
  const queryClient = useQueryClient();
  const { logout } = useAuth();

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["files", debouncedSearchQuery, fileFilter],
    queryFn: ({ pageParam }) =>
      fileApi.listFiles({
        search: debouncedSearchQuery,
        filter: fileFilter === TRASH ? ALL : fileFilter,
        trash: fileFilter === TRASH,
        lastUuid: pageParam,
        limit: 20,
      }),
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || lastPage.files.length === 0) {
        return undefined;
      }
      return lastPage.files.at(-1)?.uuid;
    },
    initialPageParam: "",
  });

  // Flatten all pages into a single array
  const files = data?.pages.flatMap((page) => page.files) ?? [];

  // Fetch file counts
  const { data: counts } = useQuery({
    queryKey: ["file-counts", debouncedSearchQuery],
    queryFn: () => fileApi.getFileCounts(debouncedSearchQuery),
  });

  // Auto-load more on scroll (optional enhancement)
  useEffect(() => {
    const handleScroll = () => {
      if (!hasNextPage || isFetchingNextPage) {
        return;
      }
      
      const scrollTop = window.scrollY;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      
      // Trigger when user is 500px from bottom
      if (scrollTop + windowHeight >= docHeight - 500) {
        fetchNextPage();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const uploadMutation = useMutation({
    mutationFn: fileApi.uploadFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      queryClient.invalidateQueries({ queryKey: ["file-counts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: fileApi.deleteFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      queryClient.invalidateQueries({ queryKey: ["file-counts"] });
      setDeleteDialogOpen(false);
      setDeletingFileUuid(null);
    },
  });

  const invalidateFiles = () => {
    queryClient.invalidateQueries({ queryKey: ["files"] });
    queryClient.invalidateQueries({ queryKey: ["file-counts"] });
  };

  const restoreMutation = useMutation({
    mutationFn: fileApi.restoreFile,
    onSuccess: invalidateFiles,
  });

  const purgeMutation = useMutation({
    mutationFn: fileApi.purgeFile,
    onSuccess: () => {
      invalidateFiles();
      setPurgingFileUuid(null);
    },
  });

  const emptyTrashMutation = useMutation({
    mutationFn: fileApi.emptyTrash,
    onSuccess: () => {
      invalidateFiles();
      setEmptyTrashOpen(false);
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ uuid, newFilename }: { uuid: string; newFilename: string }) =>
      fileApi.renameFile(uuid, newFilename),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["files"] });
      queryClient.invalidateQueries({ queryKey: ["file-counts"] });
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

  const handleDownload = (uuid: string) => {
    fileApi.downloadFile(uuid).catch((error: unknown) => console.error("Download failed", error));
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

    if (files.length === 0 && fileFilter === TRASH && !searchQuery) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">The trash is empty</p>
        </div>
      );
    }

    if (files.length === 0 && (searchQuery || fileFilter !== ALL)) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">
            No {fileFilter === ALL ? "files" : fileFilter === TRASH ? "files in the trash" : fileFilter} found
            {searchQuery && ` matching "${searchQuery}"`}
          </p>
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

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {files.map((file) => (
          <FileCard
            key={file.uuid}
            file={file}
            onDelete={handleDelete}
            onDownload={handleDownload}
            onPreview={setPreviewFile}
            onRename={handleRename}
            onRestore={(uuid) => restoreMutation.mutate(uuid)}
            onPurge={setPurgingFileUuid}
            isDeleting={
              (deleteMutation.isPending && deletingFileUuid === file.uuid) ||
              (purgeMutation.isPending && purgingFileUuid === file.uuid)
            }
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

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative max-w-2xl mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Search files by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 h-11 text-base"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {searchQuery && (
            <p className="text-sm text-muted-foreground text-center mt-2">
              {debouncedSearchQuery === searchQuery ? (
                <>{files.length} result{files.length === 1 ? '' : 's'} for "{searchQuery}"</>
              ) : (
                <>Searching for "{searchQuery}"...</>
              )}
            </p>
          )}
        </div>

        {/* Filter buttons */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <Button
            variant={fileFilter === ALL ? "default" : "outline"}
            onClick={() => setFileFilter(ALL)}
            size="sm"
            className="whitespace-nowrap"
          >
            All Files {counts && `(${counts.total})`}
          </Button>
          <Button
            variant={fileFilter === IMAGES ? "default" : "outline"}
            onClick={() => setFileFilter(IMAGES)}
            size="sm"
            className="whitespace-nowrap"
          >
            <ImageIcon className="mr-2 h-4 w-4" />
            Images {counts && `(${counts.images})`}
          </Button>
          <Button
            variant={fileFilter === DOCUMENTS ? "default" : "outline"}
            onClick={() => setFileFilter(DOCUMENTS)}
            size="sm"
            className="whitespace-nowrap"
          >
            <FileText className="mr-2 h-4 w-4" />
            Documents {counts && `(${counts.documents})`}
          </Button>
          <Button
            variant={fileFilter === TRASH ? "default" : "outline"}
            onClick={() => setFileFilter(TRASH)}
            size="sm"
            className="whitespace-nowrap"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Trash {counts && `(${counts.trash})`}
          </Button>
          {fileFilter === TRASH && (counts?.trash ?? 0) > 0 && (
            <Button
              variant="destructive"
              onClick={() => setEmptyTrashOpen(true)}
              size="sm"
              className="whitespace-nowrap ml-auto"
            >
              Empty trash
            </Button>
          )}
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

        {/* Load More Button / Infinite Scroll Trigger */}
        {hasNextPage && (
          <div className="flex justify-center mt-8 mb-4">
            <Button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              size="lg"
              variant="outline"
            >
              {isFetchingNextPage ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Loading more...
                </>
              ) : (
                "Load More Files"
              )}
            </Button>
          </div>
        )}

        {isFetchingNextPage && !hasNextPage && (
          <div className="flex justify-center mt-8 mb-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>

      <PreviewDialog
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
      />

      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleConfirmDelete}
        title="Move to the trash?"
        description="You can restore it from the trash. It will be deleted for good after 30 days."
        confirmLabel="Move to trash"
        isLoading={deleteMutation.isPending}
      />

      <DeleteDialog
        open={purgingFileUuid !== null}
        onOpenChange={(open) => !open && setPurgingFileUuid(null)}
        onConfirm={() => purgingFileUuid && purgeMutation.mutate(purgingFileUuid)}
        title="Delete for good?"
        description="This file will be deleted permanently. This cannot be undone."
        confirmLabel="Delete for good"
        isLoading={purgeMutation.isPending}
      />

      <DeleteDialog
        open={emptyTrashOpen}
        onOpenChange={setEmptyTrashOpen}
        onConfirm={() => emptyTrashMutation.mutate()}
        title="Empty the trash?"
        description={`The ${counts?.trash ?? 0} file(s) in the trash will be deleted permanently. This cannot be undone.`}
        confirmLabel="Empty trash"
        isLoading={emptyTrashMutation.isPending}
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
