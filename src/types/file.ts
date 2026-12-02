export interface FileData {
  uuid: string;
  filename: string;
  object_name: string;
  size: number;
  last_modified: number;
  file_url: string;
  deleted_at: number; // milliseconds, 0 when not in the trash
}

export interface FileListResponse {
  files: FileData[];
}

export interface DeleteFileResponse {
  success: boolean;
  message?: string;
}
