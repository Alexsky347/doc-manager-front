export interface FileData {
  uuid: string;
  filename: string;
  object_name: string;
  size: number;
  last_modified: number;
  file_url: string;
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
