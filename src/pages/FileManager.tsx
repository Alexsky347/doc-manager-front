import { DeleteDialog } from "@/components/DeleteDialog";
import { FileCard } from "@/components/FileCard";
import { FileUpload } from "@/components/FileUpload";
import { FilterTabs } from "@/components/FilterTabs";
import { FolderCard } from "@/components/FolderCard";
import { FolderNameDialog } from "@/components/FolderNameDialog";
import { FolderToolbar } from "@/components/FolderToolbar";
import { ItemList } from "@/components/ItemList";
import type { FileActions, FolderActions, ItemInteractions } from "@/components/ItemMenus";
import { MoveDialog } from "@/components/MoveDialog";
import { PreviewDialog } from "@/components/PreviewDialog";
import { RenameDialog } from "@/components/RenameDialog";
import { SearchBar } from "@/components/SearchBar";
import { SelectionBar } from "@/components/SelectionBar";
import { ShareDialog } from "@/components/ShareDialog";
import { UploadPanel } from "@/components/UploadPanel";
import { UserMenu } from "@/components/UserMenu";
import { Button } from "@/components/ui/button";
import { useFileMutations } from "@/hooks/useFileMutations";
import { useIsMobile } from "@/hooks/useIsMobile";
import { useScrollDirection } from "@/hooks/useScrollDirection";
import { useSelection } from "@/hooks/useSelection";
import { useUploadQueue } from "@/hooks/useUploadQueue";
import { hasExternalFiles, type DraggedItem } from "@/lib/dragItems";
import { errorMessage } from "@/lib/errors";
import { ALL, DOCUMENTS, IMAGES, SORT_ORDERS, TRASH, type FileFilter, type SortOrder, type ViewMode } from "@/lib/fileFilters";
import { readPreference, savePreference } from "@/lib/preferences";
import { fileApi } from "@/services/fileService";
import type { FileData, FolderData } from "@/types/file";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Loader2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

// Text shown when a search or a filter finds nothing
const EMPTY_RESULT = {
  [ALL]: "empty.noFiles",
  [IMAGES]: "empty.noImages",
  [DOCUMENTS]: "empty.noDocuments",
  [TRASH]: "empty.noTrash",
} as const satisfies Record<FileFilter, string>;

const SEARCH_DEBOUNCE_MS = 300;
const PAGE_SIZE = 20;
// Next page loaded when the bottom of the page is this close
const LOAD_MORE_DISTANCE_PX = 500;

// Items moved through the Move dialog, and the folder they are in (null: different folders)
interface Moving {
  items: DraggedItem[];
  from: string | null;
}

export default function FileManager() {
  const { t } = useTranslation();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [renamingFile, setRenamingFile] = useState<{ uuid: string; filename: string } | null>(null);
  const [previewFile, setPreviewFile] = useState<FileData | null>(null);
  const [sharingFile, setSharingFile] = useState<FileData | null>(null);
  // File to delete for good, from the trash
  const [purgingFileUuid, setPurgingFileUuid] = useState<string | null>(null);
  const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);
  // Folder shown in the "All Files" view, "" for the root
  const [currentFolderUuid, setCurrentFolderUuid] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>(() => readPreference("view-mode", ["grid", "list"], "grid"));
  const [sort, setSort] = useState<SortOrder>(() => readPreference("sort-order", SORT_ORDERS, "newest"));
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [renamingFolder, setRenamingFolder] = useState<FolderData | null>(null);
  const [purgingFolderUuid, setPurgingFolderUuid] = useState<string | null>(null);
  const [moving, setMoving] = useState<Moving | null>(null);
  // Files dragged from the computer over the page
  const [dropDepth, setDropDepth] = useState(0);
  const [fileFilter, setFileFilter] = useState<FileFilter>(ALL);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMobile = useIsMobile();
  const showHeader = useScrollDirection();

  const changeViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    savePreference("view-mode", mode);
  };
  const changeSort = (order: SortOrder) => {
    setSort(order);
    savePreference("sort-order", order);
  };

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearchQuery(searchQuery), SEARCH_DEBOUNCE_MS);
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
        limit: PAGE_SIZE,
      }),
    getNextPageParam: (lastPage) => {
      if (!lastPage.hasMore || lastPage.files.length === 0) {
        return undefined;
      }
      return lastPage.files.at(-1)?.uuid;
    },
    initialPageParam: "",
  });

  const files = data?.pages.flatMap((page) => page.files) ?? [];
  // Folders come with the first page only
  const folders = data?.pages[0]?.folders ?? [];
  const folderPath = data?.pages[0]?.path ?? [];
  // Folder navigation applies to the plain "All Files" view; search and filters look everywhere
  const browsingFolders = fileFilter === ALL && !debouncedSearchQuery;

  const { data: counts } = useQuery({
    queryKey: ["file-counts", debouncedSearchQuery],
    queryFn: () => fileApi.getFileCounts(debouncedSearchQuery),
  });

  // Loads the next page when the bottom of the page comes near
  useEffect(() => {
    const handleScroll = () => {
      if (!hasNextPage || isFetchingNextPage) {
        return;
      }
      const bottom = window.scrollY + window.innerHeight;
      if (bottom >= document.documentElement.scrollHeight - LOAD_MORE_DISTANCE_PX) {
        fetchNextPage();
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const { uploads, upload, cancel: cancelUpload, dismiss: dismissUpload, isUploading } = useUploadQueue();

  // A selection only holds in the view it was made in, for the items still shown there
  const shownItems: DraggedItem[] = [
    ...folders.map((folder) => ({ uuid: folder.uuid, name: folder.name, isFolder: true })),
    ...files.map((file) => ({ uuid: file.uuid, name: file.filename, isFolder: false })),
  ];
  const selection = useSelection(`${currentFolderUuid}|${fileFilter}|${debouncedSearchQuery}`, shownItems);
  const { selectedItems } = selection;

  const mutations = useFileMutations({
    onFilePurged: () => setPurgingFileUuid(null),
    onTrashEmptied: () => setEmptyTrashOpen(false),
    onFolderCreated: () => setNewFolderOpen(false),
    onFolderRenamed: () => setRenamingFolder(null),
    onFolderPurged: () => setPurgingFolderUuid(null),
    onMoved: () => {
      setMoving(null);
      selection.clear();
    },
    onTrashedMany: selection.clear,
    onFileRenamed: () => setRenamingFile(null),
  });

  const interactions: ItemInteractions = {
    isSelected: (uuid) => selectedItems.some((item) => item.uuid === uuid),
    onToggleSelect: selection.toggle,
    dragPayload: (item) => (selectedItems.some((selected) => selected.uuid === item.uuid) ? selectedItems : [item]),
    onDropItems: (folderUuid, items) => mutations.move.mutate({ items, folderUuid }),
  };

  // Nothing is selected or dragged in the trash
  const itemInteractions = fileFilter === TRASH ? undefined : interactions;

  const openFolder = (uuid: string) => {
    setCurrentFolderUuid(uuid);
    setFileFilter(ALL);
    setSearchQuery("");
  };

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
    e.target.value = "";
  };

  const handleUploadClick = () => {
    if (isMobile) {
      fileInputRef.current?.click();
    } else {
      setUploadOpen(true);
    }
  };

  const handleDownload = (uuid: string) => {
    fileApi.downloadFile(uuid).catch((error: unknown) =>
      toast.error(errorMessage(error, t("toast.downloadFailed"))),
    );
  };

  const isDeleting = (uuid: string) =>
    (mutations.trashFile.isPending && mutations.trashFile.variables?.uuid === uuid) ||
    (mutations.purgeFile.isPending && purgingFileUuid === uuid);

  const fileActions: FileActions = {
    onDelete: (file) => mutations.trashFile.mutate({ uuid: file.uuid, name: file.filename }),
    onDownload: handleDownload,
    onPreview: setPreviewFile,
    onRename: (uuid, filename) => setRenamingFile({ uuid, filename }),
    onMove: (moved) =>
      setMoving({ items: [{ uuid: moved.uuid, name: moved.filename, isFolder: false }], from: moved.folder_uuid }),
    onShare: setSharingFile,
    onRestore: (uuid) => mutations.restoreFile.mutate(uuid),
    onPurge: setPurgingFileUuid,
  };

  const folderActions: FolderActions = {
    onOpen: (opened) => openFolder(opened.uuid),
    onRename: setRenamingFolder,
    onMove: (moved) =>
      setMoving({ items: [{ uuid: moved.uuid, name: moved.name, isFolder: true }], from: moved.parent_uuid }),
    onDelete: (deleted) => mutations.trashFolder.mutate({ uuid: deleted.uuid, name: deleted.name }),
    onRestore: (uuid) => mutations.restoreFolder.mutate(uuid),
    onPurge: setPurgingFolderUuid,
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" aria-busy="true">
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
          <p className="text-muted-foreground text-lg mb-4" role="alert">
            {errorMessage(listError, t("empty.loadError"))}
          </p>
          <Button onClick={mutations.invalidateFiles} variant="outline">
            {t("common.tryAgain")}
          </Button>
        </div>
      );
    }

    const isEmpty = files.length === 0 && folders.length === 0;
    const emptyMessage = (text: string) => (
      <div className="text-center py-20">
        <p className="text-muted-foreground text-lg">{text}</p>
      </div>
    );

    if (isEmpty && fileFilter === TRASH && !searchQuery) {
      return emptyMessage(t("empty.trash"));
    }
    if (isEmpty && (searchQuery || fileFilter !== ALL)) {
      return emptyMessage(
        t(EMPTY_RESULT[fileFilter]) + (searchQuery ? ` ${t("empty.matching", { query: searchQuery })}` : ""),
      );
    }
    if (isEmpty && currentFolderUuid) {
      return emptyMessage(t("empty.folder"));
    }
    if (isEmpty) {
      return (
        <div className="text-center py-20">
          <p className="text-muted-foreground text-lg mb-4">{t("empty.nothing")}</p>
          <Button onClick={handleUploadClick} size="lg" disabled={isUploading}>
            <Upload className="mr-2 h-5 w-5" aria-hidden="true" />
            {isUploading ? t("header.uploading") : t("empty.uploadFirst")}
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
            <Upload className="mx-auto mb-2 h-8 w-8" aria-hidden="true" />
            <p className="font-medium">
              {t("drop.uploadTo", {
                target: browsingFolders && folderPath.length > 0 ? `« ${folderPath.at(-1)?.name} »` : t("common.home"),
              })}
            </p>
          </div>
        </div>
      )}
      {/* Sticky header: the content always starts below it, whatever its height. On phones it
          is one line, with icon-only buttons. It comes back when it holds the keyboard focus. */}
      <header
        className={`sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b shadow-sm transition-transform duration-300 focus-within:translate-y-0 ${
          showHeader ? "translate-y-0" : "-translate-y-full"
        }`}
      >
        <div className="container mx-auto px-4 py-3 md:py-4 max-w-full lg:max-w-[80%]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/logo.svg" alt="" className="h-9 w-9 shrink-0 md:h-12 md:w-12" />
              <div className="min-w-0">
                <h1 className="truncate text-xl md:text-3xl font-bold">{t("header.title")}</h1>
                <p className="hidden md:block text-muted-foreground text-sm">{t("header.subtitle")}</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                onClick={handleUploadClick}
                disabled={isUploading}
                aria-label={t("header.upload")}
                className="md:h-11 md:px-6"
              >
                <Upload className="h-5 w-5 lg:mr-2" aria-hidden="true" />
                <span className="hidden lg:inline">{isUploading ? t("header.uploading") : t("header.upload")}</span>
              </Button>
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-full lg:max-w-[80%]">
        <SearchBar
          query={searchQuery}
          onChange={setSearchQuery}
          status={
            debouncedSearchQuery === searchQuery
              ? t("search.results", { count: files.length, query: searchQuery })
              : t("search.searching", { query: searchQuery })
          }
        />

        <FilterTabs
          filter={fileFilter}
          counts={counts}
          onChange={setFileFilter}
          onEmptyTrash={() => setEmptyTrashOpen(true)}
        />

        <FolderToolbar
          path={browsingFolders ? folderPath : null}
          currentFolderUuid={currentFolderUuid}
          onOpenFolder={openFolder}
          onDropItems={interactions.onDropItems}
          sort={sort}
          onSortChange={changeSort}
          viewMode={viewMode}
          onViewModeChange={changeViewMode}
          onNewFolder={() => setNewFolderOpen(true)}
        />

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
            <FileUpload onFilesSelected={handleFilesSelected} disabled={isUploading} />
            {isUploading && (
              <p className="text-center mt-4 text-sm text-muted-foreground">{t("header.uploading")}</p>
            )}
          </div>
        )}

        {selectedItems.length > 0 && (
          <SelectionBar
            count={selectedItems.length}
            isTrashing={mutations.trashMany.isPending}
            onSelectAll={selection.selectAll}
            onMove={() => setMoving({ items: selectedItems, from: browsingFolders ? currentFolderUuid : null })}
            onTrash={() => mutations.trashMany.mutate(selectedItems)}
            onClear={selection.clear}
          />
        )}

        {renderContent()}

        {hasNextPage && (
          <div className="flex justify-center mt-8 mb-4">
            <Button onClick={() => fetchNextPage()} disabled={isFetchingNextPage} size="lg" variant="outline">
              {isFetchingNextPage ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
                  {t("list.loadingMore")}
                </>
              ) : (
                t("list.loadMore")
              )}
            </Button>
          </div>
        )}
      </main>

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
        onConfirm={() => purgingFileUuid && mutations.purgeFile.mutate(purgingFileUuid)}
        title={t("dialogs.purgeFileTitle")}
        description={t("dialogs.purgeFileText")}
        confirmLabel={t("common.deleteForGood")}
        isLoading={mutations.purgeFile.isPending}
      />

      <DeleteDialog
        open={emptyTrashOpen}
        onOpenChange={setEmptyTrashOpen}
        onConfirm={() => mutations.emptyTrash.mutate(counts?.trash ?? 0)}
        title={t("dialogs.emptyTrashTitle")}
        description={t("dialogs.emptyTrashText", { count: counts?.trash ?? 0 })}
        confirmLabel={t("tabs.emptyTrash")}
        isLoading={mutations.emptyTrash.isPending}
      />

      <ShareDialog file={sharingFile} onClose={() => setSharingFile(null)} />

      <UploadPanel uploads={uploads} onCancel={cancelUpload} onDismiss={dismissUpload} />

      <FolderNameDialog
        open={newFolderOpen}
        title={t("dialogs.newFolderTitle")}
        confirmLabel={t("common.create")}
        error={mutations.createFolder.error && errorMessage(mutations.createFolder.error)}
        isPending={mutations.createFolder.isPending}
        onConfirm={(name) => mutations.createFolder.mutate({ name, parentUuid: currentFolderUuid })}
        onCancel={() => {
          setNewFolderOpen(false);
          mutations.createFolder.reset();
        }}
      />

      <FolderNameDialog
        open={renamingFolder !== null}
        title={t("dialogs.renameFolderTitle")}
        confirmLabel={t("common.rename")}
        initialName={renamingFolder?.name}
        error={mutations.renameFolder.error && errorMessage(mutations.renameFolder.error)}
        isPending={mutations.renameFolder.isPending}
        onConfirm={(name) => renamingFolder && mutations.renameFolder.mutate({ uuid: renamingFolder.uuid, name })}
        onCancel={() => {
          setRenamingFolder(null);
          mutations.renameFolder.reset();
        }}
      />

      <MoveDialog
        items={moving?.items ?? null}
        startFolderUuid={moving ? moving.from : ""}
        error={mutations.move.error && errorMessage(mutations.move.error)}
        isPending={mutations.move.isPending}
        onConfirm={(folderUuid) => moving && mutations.move.mutate({ items: moving.items, folderUuid })}
        onCancel={() => {
          setMoving(null);
          mutations.move.reset();
        }}
      />

      <DeleteDialog
        open={purgingFolderUuid !== null}
        onOpenChange={(open) => !open && setPurgingFolderUuid(null)}
        onConfirm={() => purgingFolderUuid && mutations.purgeFolder.mutate(purgingFolderUuid)}
        title={t("dialogs.purgeFolderTitle")}
        description={t("dialogs.purgeFolderText")}
        confirmLabel={t("common.deleteForGood")}
        isLoading={mutations.purgeFolder.isPending}
      />

      <RenameDialog
        open={renamingFile !== null}
        currentFilename={renamingFile?.filename ?? ""}
        onConfirm={(newFilename) => renamingFile && mutations.renameFile.mutate({ uuid: renamingFile.uuid, newFilename })}
        onCancel={() => setRenamingFile(null)}
        isRenaming={mutations.renameFile.isPending}
      />
    </div>
  );
}
