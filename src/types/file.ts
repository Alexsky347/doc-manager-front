export interface FileData {
  uuid: string;
  filename: string;
  object_name: string;
  size: number;
  last_modified: number;
  file_url: string;
}

export interface FileListResponse {
  files: FileData[];
}

export interface UploadFileRequest {
  filename: string;
  content: string; // base64 encoded
}

export interface DeleteFileResponse {
  success: boolean;
  message?: string;
}
