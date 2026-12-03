export const ALL = "all";
export const IMAGES = "images";
export const DOCUMENTS = "documents";
export const TRASH = "trash";

export type FileFilter = typeof ALL | typeof IMAGES | typeof DOCUMENTS | typeof TRASH;

// Labels are under "sort." in the translations
export const SORT_ORDERS = ["newest", "oldest", "name", "name_desc", "largest", "smallest"] as const;
export type SortOrder = (typeof SORT_ORDERS)[number];

export type ViewMode = "grid" | "list";
