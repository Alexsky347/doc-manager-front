export interface FileData {
  uuid: string;
  filename: string;
  object_name: string;
  size: number;
  last_modified: number;
  file_url: string;
  thumbnail_url: string; // small JPEG preview of an image, empty while there is none
  deleted_at: number; // milliseconds, 0 when not in the trash
  folder_uuid: string; // empty at the root
}

export interface FileListResponse {
  files: FileData[];
}

export interface DeleteFileResponse {
  success: boolean;
  message?: string;
}

export interface FolderData {
  uuid: string;
  name: string;
  parent_uuid: string; // empty at the root
  created_at: number;
  deleted_at: number; // milliseconds, 0 when not in the trash
}

export interface ShareLinkData {
  uuid: string;
  token: string;
  created_at: number;
  expires_at: number; // 0: never
  has_password: boolean;
  download_count: number;
  last_access_at: number; // 0: never used
}

export interface UserUsageData {
  username: string;
  files: number;
  bytes: number;
  trash_files: number;
  trash_bytes: number;
  folders: number;
  share_links: number;
}

// What a share link shows to a visitor without an account
// filename and size are null, and expiresAt too, while the link waits for its password
export interface PublicSharedFile {
  filename: string | null;
  size: number | null;
  previewable: boolean;
  passwordRequired: boolean;
  expiresAt: string | null;
}
