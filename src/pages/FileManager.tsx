import { DeleteDialog } from "@/components/DeleteDialog";
import { FileCard } from "@/components/FileCard";
import { FolderCard } from "@/components/FolderCard";
import { FolderNameDialog } from "@/components/FolderNameDialog";
import { ItemList } from "@/components/ItemList";
import type { FileActions, FolderActions, ItemInteractions } from "@/components/ItemMenus";
import { DropCrumb } from "@/components/DropCrumb";
import { hasExternalFiles, type DraggedItem } from "@/lib/dragItems";
import { FileUpload } from "@/components/FileUpload";
import { MoveDialog } from "@/components/MoveDialog";
import { PreviewDialog } from "@/components/PreviewDialog";
import { RenameDialog } from "@/components/RenameDialog";
import { ShareDialog } from "@/components/ShareDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UploadPanel } from "@/components/UploadPanel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/useAuth";
import { useUploadQueue } from "@/hooks/useUploadQueue";
import { errorMessage } from "@/lib/errors";
import { fileApi } from "@/services/fileService";
import type { FileData, FolderData } from "@/types/file";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpDown, ChevronRight, FileText, FolderInput, FolderPlus, Home, Image as ImageIcon, LayoutGrid, List, Loader2, LogOut, Search, Shield, Trash2, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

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

const SORT_ORDERS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name (A to Z)" },
  { value: "name_desc", label: "Name (Z to A)" },
  { value: "largest", label: "Largest first" },
  { value: "smallest", label: "Smallest first" },
] as const;
type SortOrder = (typeof SORT_ORDERS)[number]["value"];
type ViewMode = "grid" | "list";

// Display preferences of this browser only: storage may be unavailable (private mode)
const readPreference = <T extends string>(key: string, allowed: readonly T[], fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value as T) ? (value as T) : fallback;
  } catch {
    return fallback;
  }
};

const savePreference = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not saved: the choice still applies until the page is reloaded
  }
};

/**
 * Runs an operation on every item, all of them even when some fail. Resolves to the number
 * of items; rejects with a summary when any failed.
 */
const forEachItem = async (items: DraggedItem[], operation: (item: DraggedItem) => Promise<unknown>): Promise<number> => {
  const results = await Promise.allSettled(items.map(operation));
  const failures = results.filter((result): result is PromiseRejectedResult => result.status === "rejected");
  if (failures.length > 0) {
    const reason = errorMessage(failures[0].reason);
    throw new Error(items.length === 1 ? reason : `${failures.length} of ${items.length} items failed: ${reason}`);
  }
  return items.length;
};

export default function FileManager() {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renamingFile, setRenamingFile] = useState<{ uuid: string; filename: string } | null>(null);
  const [previewFile, setPreviewFile] = useState<FileData | null>(null);
  const [sharingFile, setSharingFile] = useState<FileData | null>(null);
  // File to delete for good, from the trash
  const [purgingFileUuid, setPurgingFileUuid] = useState<string | null>(null);
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);
  // Folder shown in the "All Files" view, "" for the root
  const [currentFolderUuid, setCurrentFolderUuid] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(() => readPreference("view-mode", ["grid", "list"], "grid"));
  const [sort, setSort] = useState<SortOrder>(() =>
    readPreference("sort-order", SORT_ORDERS.map((order) => order.value), "newest"),
  );
  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    savePreference("view-mode", mode);
  };
  const changeSort = (order: SortOrder) => {
    setSort(order);
    savePreference("sort-order", order);
  };
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [renamingFolder, setRenamingFolder] = useState<FolderData | null>(null);
  const [purgingFolderUuid, setPurgingFolderUuid] = useState<string | null>(null);
  // Items being moved through the Move dialog, and the folder they are in ("" if mixed)
  const [moving, setMoving] = useState<{ items: DraggedItem[]; from: string } | null>(null);
  // Selected items, for the context they were selected in (folder, filter, search)
  const [selection, setSelection] = useState<{ context: string; items: Map<string, DraggedItem> }>({
    context: "",
    items: new Map(),
  });
  // Files dragged from the computer over the page
  const [dropDepth, setDropDepth] = useState(0);
  const [fileFilter, setFileFilter] = useState<FileFilter>(ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const showHeader = useScrollDirection();
  const queryClient = useQueryClient();
  const { logout, isAdmin } = useAuth();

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
    isError,
    error: listError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["files", debouncedSearchQuery, fileFilter, currentFolderUuid, sort],
    queryFn: ({ pageParam }) =>
      fileApi.listFiles({
        search: debouncedSearchQuery,
        filter: fileFilter === TRASH ? ALL : fileFilter,
        trash: fileFilter === TRASH,
        folderUuid: currentFolderUuid,
        sort,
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
  // Folders come with the first page only
  const folders = data?.pages[0]?.folders ?? [];
  const folderPath = data?.pages[0]?.path ?? [];
  // Folder navigation applies to the plain "All Files" view; search and filters look everywhere
  const browsingFolders = fileFilter === ALL && !debouncedSearchQuery;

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

  const { uploads, upload, dismiss: dismissUpload, isUploading } = useUploadQueue();

  const invalidateFiles = () => {
    queryClient.invalidateQueries({ queryKey: ["files"] });
    queryClient.invalidateQueries({ queryKey: ["file-counts"] });
  };

  // Every action reports its failure: the message comes from the backend
  const notifyError = (error: Error) => toast.error(errorMessage(error));

  const restoreMutation = useMutation({
    mutationFn: fileApi.restoreFile,
    onSuccess: () => {
      invalidateFiles();
      toast.success("File restored");
    },
    onError: notifyError,
  });

  // No confirmation: the file goes to the trash, and the toast offers to take it back
  const deleteMutation = useMutation({
    mutationFn: ({ uuid }: { uuid: string; name: string }) => fileApi.deleteFile(uuid),
    onSuccess: (_result, { uuid, name }) => {
      invalidateFiles();
      toast.success(`"${name}" moved to the trash`, {
        action: { label: "Undo", onClick: () => restoreMutation.mutate(uuid) },
      });
    },
    onError: notifyError,
  });

  const purgeMutation = useMutation({
    mutationFn: fileApi.purgeFile,
    onSuccess: () => {
      invalidateFiles();
      setPurgingFileUuid(null);
      toast.success("File deleted for good");
    },
    onError: notifyError,
  });

  const emptyTrashMutation = useMutation({
    mutationFn: fileApi.emptyTrash,
    onSuccess: (result) => {
      invalidateFiles();
      setEmptyTrashOpen(false);
      toast.success(result.message);
    },
    onError: notifyError,
  });

  const createFolderMutation = useMutation({
    mutationFn: fileApi.createFolder,
    onSuccess: (folder) => {
      invalidateFiles();
      setNewFolderOpen(false);
      toast.success(`Folder "${folder.name}" created`);
    },
  });

  const renameFolderMutation = useMutation({
    mutationFn: fileApi.renameFolder,
    onSuccess: () => {
      invalidateFiles();
      setRenamingFolder(null);
      toast.success("Folder renamed");
    },
  });

  const restoreFolderMutation = useMutation({
    mutationFn: fileApi.restoreFolder,
    onSuccess: () => {
      invalidateFiles();
      toast.success("Folder restored");
    },
    onError: notifyError,
  });

  const deleteFolderMutation = useMutation({
    mutationFn: ({ uuid }: { uuid: string; name: string }) => fileApi.deleteFolder(uuid),
    onSuccess: (_result, { uuid, name }) => {
      invalidateFiles();
      toast.success(`"${name}" and its content moved to the trash`, {
        action: { label: "Undo", onClick: () => restoreFolderMutation.mutate(uuid) },
      });
    },
    onError: notifyError,
  });

  const purgeFolderMutation = useMutation({
    mutationFn: fileApi.purgeFolder,
    onSuccess: () => {
      invalidateFiles();
      setPurgingFolderUuid(null);
      toast.success("Folder deleted for good");
    },
    onError: notifyError,
  });

  const moveMutation = useMutation({
    mutationFn: ({ items, folderUuid }: { items: DraggedItem[]; folderUuid: string }) =>
      forEachItem(items, (item) =>
        item.isFolder
          ? fileApi.moveFolder({ uuid: item.uuid, folderUuid })
          : fileApi.moveFile({ uuid: item.uuid, folderUuid }),
      ),
    onSuccess: (count) => {
      invalidateFiles();
      setMoving(null);
      clearSelection();
      toast.success(count === 1 ? "Moved" : `${count} items moved`);
    },
    onError: (error) => {
      invalidateFiles();
      notifyError(error);
    },
  });

  // Several items to the trash at once, with one Undo for all of them
  const trashManyMutation = useMutation({
    mutationFn: (items: DraggedItem[]) =>
      forEachItem(items, (item) => (item.isFolder ? fileApi.deleteFolder(item.uuid) : fileApi.deleteFile(item.uuid))),
    onSuccess: (count, items) => {
      invalidateFiles();
      clearSelection();
      toast.success(`${count} items moved to the trash`, {
        action: {
          label: "Undo",
          onClick: () =>
            forEachItem(items, (item) =>
              item.isFolder ? fileApi.restoreFolder(item.uuid) : fileApi.restoreFile(item.uuid),
            )
              .then(() => toast.success("Restored"))
              .catch(notifyError)
              .finally(invalidateFiles),
        },
      });
    },
    onError: (error) => {
      invalidateFiles();
      notifyError(error);
    },
  });

  // A selection only holds in the view it was made in
  const selectionContext = `${currentFolderUuid}|${fileFilter}|${debouncedSearchQuery}`;
  const selectedItems = selection.context === selectionContext ? [...selection.items.values()] : [];
  const clearSelection = () => setSelection({ context: "", items: new Map() });
  const toggleSelected = (item: DraggedItem) =>
    setSelection((current) => {
      const items = new Map(current.context === selectionContext ? current.items : []);
      if (items.has(item.uuid)) {
        items.delete(item.uuid);
      } else {
        items.set(item.uuid, item);
      }
      return { context: selectionContext, items };
    });
  const selectAll = () =>
    setSelection({
      context: selectionContext,
      items: new Map([
        ...folders.map((folder): [string, DraggedItem] => [folder.uuid, { uuid: folder.uuid, name: folder.name, isFolder: true }]),
        ...files.map((file): [string, DraggedItem] => [file.uuid, { uuid: file.uuid, name: file.filename, isFolder: false }]),
      ]),
    });

  const interactions: ItemInteractions = {
    isSelected: (uuid) => selectedItems.some((item) => item.uuid === uuid),
    onToggleSelect: toggleSelected,
    dragPayload: (item) => (selectedItems.some((selected) => selected.uuid === item.uuid) ? selectedItems : [item]),
    onDropItems: (folderUuid, items) => moveMutation.mutate({ items, folderUuid }),
  };

  // Nothing is selected or dragged in the trash
  const itemInteractions = fileFilter === TRASH ? undefined : interactions;

  const openFolder = (uuid: string) => {
    setCurrentFolderUuid(uuid);
    setFileFilter(ALL);
    setSearchQuery("");
  };

  const renameMutation = useMutation({
    mutationFn: ({ uuid, newFilename }: { uuid: string; newFilename: string }) =>
      fileApi.renameFile(uuid, newFilename),
    onSuccess: () => {
      invalidateFiles();
      setRenameDialogOpen(false);
      setRenamingFile(null);
      toast.success("File renamed");
    },
    onError: notifyError,
  });

  // Uploads go to the folder being browsed; search and filters show every folder: the root then
  const uploadFiles = (selectedFiles: File[]) => upload(selectedFiles, browsingFolders ? currentFolderUuid : "");

  const handleFilesSelected = (selectedFiles: File[]) => {
    setUploadOpen(false);
    uploadFiles(selectedFiles);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      uploadFiles(selectedFiles);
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

  const handleDelete = (file: FileData) => {
    deleteMutation.mutate({ uuid: file.uuid, name: file.filename });
  };

  const handleDownload = (uuid: string) => {
    fileApi.downloadFile(uuid).catch((error: unknown) =>
      toast.error(errorMessage(error, "Download failed")),
    );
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

    // Not "No files yet": that would suggest the files are gone
    if (isError) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">{errorMessage(listError, "Could not load your files.")}</p>
          <Button onClick={invalidateFiles} variant="outline">
            Try again
          </Button>
        </div>
      );
    }

    const isEmpty = files.length === 0 && folders.length === 0;

    if (isEmpty && fileFilter === TRASH && !searchQuery) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">The trash is empty</p>
        </div>
      );
    }

    if (isEmpty && (searchQuery || fileFilter !== ALL)) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">
            No {fileFilter === ALL ? "files" : fileFilter === TRASH ? "files in the trash" : fileFilter} found
            {searchQuery && ` matching "${searchQuery}"`}
          </p>
        </div>
      );
    }

    if (isEmpty && currentFolderUuid) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg">This folder is empty</p>
        </div>
      );
    }

    if (isEmpty) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">No files yet</p>
          <Button onClick={handleUploadClick} size="lg" disabled={isUploading}>
            <Upload className="mr-2 h-5 w-5" />
            {isUploading ? "Uploading..." : "Upload Your First File"}
          </Button>
        </div>
      );
    }

    if (viewMode === "list") {
      return (
        <ItemList
          folders={folders}
          files={files}
          fileActions={fileActions}
          folderActions={folderActions}
          interactions={itemInteractions}
          isDeleting={isDeleting}
        />
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {folders.map((folder) => (
          <FolderCard key={folder.uuid} folder={folder} actions={folderActions} interactions={itemInteractions} />
        ))}
        {files.map((file) => (
          <FileCard
            key={file.uuid}
            file={file}
            actions={fileActions}
            interactions={itemInteractions}
            isDeleting={isDeleting(file.uuid)}
          />
        ))}
      </div>
    );
  };

  const fileActions: FileActions = {
    onDelete: handleDelete,
    onDownload: handleDownload,
    onPreview: setPreviewFile,
    onRename: handleRename,
    onMove: (moved) =>
      setMoving({ items: [{ uuid: moved.uuid, name: moved.filename, isFolder: false }], from: moved.folder_uuid }),
    onShare: setSharingFile,
    onRestore: (uuid) => restoreMutation.mutate(uuid),
    onPurge: setPurgingFileUuid,
  };

  const folderActions: FolderActions = {
    onOpen: (opened) => openFolder(opened.uuid),
    onRename: setRenamingFolder,
    onMove: (moved) =>
      setMoving({ items: [{ uuid: moved.uuid, name: moved.name, isFolder: true }], from: moved.parent_uuid }),
    onDelete: (deleted) => deleteFolderMutation.mutate({ uuid: deleted.uuid, name: deleted.name }),
    onRestore: (uuid) => restoreFolderMutation.mutate(uuid),
    onPurge: setPurgingFolderUuid,
  };

  function isDeleting(uuid: string) {
    return (
      (deleteMutation.isPending && deleteMutation.variables?.uuid === uuid) ||
      (purgeMutation.isPending && purgingFileUuid === uuid)
    );
  }

  return (
    <div
      className="min-h-screen bg-background w-full overflow-x-clip"
      // Files dragged from the computer: drop anywhere to upload them to the folder being browsed
      onDragEnter={(event) => hasExternalFiles(event) && setDropDepth((depth) => depth + 1)}
      onDragLeave={(event) => hasExternalFiles(event) && setDropDepth((depth) => Math.max(0, depth - 1))}
      onDragOver={(event) => hasExternalFiles(event) && event.preventDefault()}
      onDrop={(event) => {
        if (!hasExternalFiles(event)) {
          return;
        }
        event.preventDefault();
        setDropDepth(0);
        uploadFiles(Array.from(event.dataTransfer.files));
      }}
    >
      {dropDepth > 0 && (
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-primary/10 p-8">
          <div className="rounded-xl border-2 border-dashed border-primary bg-card px-8 py-6 text-center shadow-lg">
            <Upload className="mx-auto mb-2 h-8 w-8" />
            <p className="font-medium">
              Drop to upload to {browsingFolders && folderPath.length > 0 ? `"${folderPath.at(-1)?.name}"` : "Home"}
            </p>
          </div>
        </div>
      )}
      {/* Sticky header: the content always starts below it, whatever its height. On phones it
          is one line, with icon-only buttons. */}
      <div className={`sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b shadow-sm transition-transform duration-300 ${
        showHeader ? "translate-y-0" : "-translate-y-full"
      }`}>
        <div className="container mx-auto px-4 py-3 md:py-4 max-w-full lg:max-w-[80%]">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-xl md:text-3xl lg:text-4xl font-bold md:mb-2">File Manager</h1>
              <p className="hidden md:block text-muted-foreground text-base">
                Manage your documents and files
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                onClick={handleUploadClick}
                disabled={isUploading}
                aria-label="Upload files"
                className="md:h-11 md:px-8"
              >
                <Upload className="h-5 w-5 lg:mr-2" />
                <span className="hidden lg:inline">{isUploading ? "Uploading..." : "Upload Files"}</span>
              </Button>
              <ThemeToggle className="md:h-11" />
              {isAdmin && (
                <Button asChild variant="outline" className="md:h-11 md:px-8">
                  <Link to="/admin" aria-label="Administration">
                    <Shield className="h-5 w-5 lg:mr-2" />
                    <span className="hidden lg:inline">Admin</span>
                  </Link>
                </Button>
              )}
              <Button onClick={logout} variant="outline" aria-label="Logout" className="md:h-11 md:px-8">
                <LogOut className="h-5 w-5 lg:mr-2" />
                <span className="hidden lg:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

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

        {/* Breadcrumb of the folder being browsed, sort and view */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          {browsingFolders ? (
            <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label="Folder path">
              <DropCrumb
                folderUuid=""
                onOpen={() => openFolder("")}
                onDropItems={interactions.onDropItems}
                className={`flex items-center gap-1 ${currentFolderUuid ? "" : "font-semibold"}`}
              >
                <Home className="h-4 w-4" />
                Home
              </DropCrumb>
              {folderPath.map((folder, index) => (
                <span key={folder.uuid} className="flex items-center gap-1">
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  <DropCrumb
                    folderUuid={folder.uuid}
                    onOpen={() => openFolder(folder.uuid)}
                    onDropItems={interactions.onDropItems}
                    className={index === folderPath.length - 1 ? "font-semibold" : ""}
                  >
                    {folder.name}
                  </DropCrumb>
                </span>
              ))}
            </nav>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1 text-sm text-muted-foreground">
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Sort by</span>
              <select
                value={sort}
                onChange={(event) => changeSort(event.target.value as SortOrder)}
                className="h-9 rounded-md border bg-card px-2 text-sm"
              >
                {SORT_ORDERS.map((order) => (
                  <option key={order.value} value={order.value}>
                    {order.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex rounded-md border" role="group" aria-label="View">
              <Button
                variant={viewMode === "grid" ? "default" : "ghost"}
                size="sm"
                onClick={() => changeViewMode("grid")}
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                className="rounded-r-none"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => changeViewMode("list")}
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                className="rounded-l-none"
              >
                <List className="h-4 w-4" />
              </Button>
            </div>
            {browsingFolders && (
              <Button variant="outline" size="sm" onClick={() => setNewFolderOpen(true)}>
                <FolderPlus className="mr-2 h-4 w-4" />
                New folder
              </Button>
            )}
          </div>
        </div>

        {/* Hidden file input for mobile */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
          disabled={isUploading}
        />

        {/* Upload area for desktop */}
        {uploadOpen && !isMobile && (
          <div className="mb-8">
            <FileUpload
              onFilesSelected={handleFilesSelected}
              disabled={isUploading}
            />
            {isUploading && (
              <p className="text-center mt-4 text-sm text-muted-foreground">
                Uploading files...
              </p>
            )}
          </div>
        )}

        {/* Actions on the selected items */}
        {selectedItems.length > 0 && (
          <div className="sticky top-20 z-40 mb-4 flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2 shadow-md">
            <span className="px-2 text-sm font-medium">{selectedItems.length} selected</span>
            <Button variant="ghost" size="sm" onClick={selectAll}>
              Select all
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMoving({ items: selectedItems, from: browsingFolders ? currentFolderUuid : "" })}
            >
              <FolderInput className="mr-2 h-4 w-4" />
              Move
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={trashManyMutation.isPending}
              onClick={() => trashManyMutation.mutate(selectedItems)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Move to the trash
            </Button>
            <Button variant="ghost" size="sm" onClick={clearSelection} className="ml-auto" aria-label="Clear the selection">
              <X className="h-4 w-4" />
            </Button>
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
        files={files}
        onNavigate={setPreviewFile}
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

      <ShareDialog file={sharingFile} onClose={() => setSharingFile(null)} />

      <UploadPanel uploads={uploads} onDismiss={dismissUpload} />

      <FolderNameDialog
        open={newFolderOpen}
        title="New folder"
        confirmLabel="Create"
        error={createFolderMutation.error && errorMessage(createFolderMutation.error)}
        isPending={createFolderMutation.isPending}
        onConfirm={(name) => createFolderMutation.mutate({ name, parentUuid: currentFolderUuid })}
        onCancel={() => {
          setNewFolderOpen(false);
          createFolderMutation.reset();
        }}
      />

      <FolderNameDialog
        open={renamingFolder !== null}
        title="Rename folder"
        confirmLabel="Rename"
        initialName={renamingFolder?.name}
        error={renameFolderMutation.error && errorMessage(renameFolderMutation.error)}
        isPending={renameFolderMutation.isPending}
        onConfirm={(name) => renamingFolder && renameFolderMutation.mutate({ uuid: renamingFolder.uuid, name })}
        onCancel={() => {
          setRenamingFolder(null);
          renameFolderMutation.reset();
        }}
      />

      <MoveDialog
        items={moving?.items ?? null}
        startFolderUuid={moving?.from ?? ""}
        error={moveMutation.error && errorMessage(moveMutation.error)}
        isPending={moveMutation.isPending}
        onConfirm={(folderUuid) =>
          moving && moveMutation.mutate({ items: moving.items, folderUuid })
        }
        onCancel={() => {
          setMoving(null);
          moveMutation.reset();
        }}
      />

      <DeleteDialog
        open={purgingFolderUuid !== null}
        onOpenChange={(open) => !open && setPurgingFolderUuid(null)}
        onConfirm={() => purgingFolderUuid && purgeFolderMutation.mutate(purgingFolderUuid)}
        title="Delete this folder for good?"
        description="The folder and everything that was deleted with it will be deleted permanently. This cannot be undone."
        confirmLabel="Delete for good"
        isLoading={purgeFolderMutation.isPending}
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
