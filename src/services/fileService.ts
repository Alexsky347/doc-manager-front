import { FileService } from "@/generated/file_service_pb";
import type { FileData, FolderData, PublicSharedFile, ShareLinkData, UserUsageData } from "@/types/file";
import { getValidToken, keycloak } from "@/lib/keycloak";
import {
  Code,
  ConnectError,
  createClient,
  type Interceptor,
} from "@connectrpc/connect";
import { createGrpcWebTransport } from "@connectrpc/connect-web";

// Every call carries a fresh access token; a call rejected as unauthenticated
// anyway (session revoked in Keycloak) sends the user back to the login page.
const authInterceptor: Interceptor = (next) => async (request) => {
  request.header.set("Authorization", `Bearer ${await getValidToken()}`);
  try {
    return await next(request);
  } catch (error) {
    if (ConnectError.from(error).code === Code.Unauthenticated) {
      await keycloak.login();
    }
    throw error;
  }
};

const transport = createGrpcWebTransport({
  baseUrl: "/backend",
  useBinaryFormat: true,
  interceptors: [authInterceptor],
});

const getClient = () => createClient(FileService, transport);

const toFolderData = (folder: {
  uuid: string;
  name: string;
  parentUuid: string;
  createdAt: bigint;
  deletedAt: bigint;
}): FolderData => ({
  uuid: folder.uuid,
  name: folder.name,
  parent_uuid: folder.parentUuid,
  created_at: Number(folder.createdAt),
  deleted_at: Number(folder.deletedAt),
});

type OperationResult = { success: boolean; message: string };

const operation = async (call: Promise<OperationResult>): Promise<OperationResult> => {
  const response = await call;
  if (!response.success) {
    throw new Error(response.message || "Operation failed");
  }
  return { success: response.success, message: response.message };
};

// Presigned URLs point to the storage address the backend signed for. The browser
// reaches it through the same-origin /file-uploads proxy (Vite in dev, nginx in
// the container), which forwards to that address with its Host header, so the
// signature stays valid and no CORS is needed.
export const toSameOrigin = (url: string): string => {
  const parsed = new URL(url, globalThis.location.origin);
  return parsed.pathname + parsed.search;
};

export const fileApi = {
  listFiles: async (
    params: {
      search?: string;
      filter?: string;
      lastUuid?: string;
      limit?: number;
      trash?: boolean;
      folderUuid?: string;
    } = {},
  ): Promise<{ files: FileData[]; hasMore: boolean; folders: FolderData[]; path: FolderData[] }> => {
    const client = getClient();
    const response = await client.listUserFiles(
      {
        search: params.search || "",
        filter: params.filter || "all",
        lastUuid: params.lastUuid || "",
        limit: params.limit || 20,
        trash: params.trash ?? false,
        folderUuid: params.folderUuid || "",
      },
    );

    const files = response.files.map((f) => ({
      uuid: f.uuid,
      filename: f.filename,
      object_name: f.objectName,
      size: Number(f.size),
      last_modified: Number(f.lastModified),
      file_url: toSameOrigin(f.fileUrl),
      deleted_at: Number(f.deletedAt),
      folder_uuid: f.folderUuid,
    }));

    return {
      files,
      hasMore: response.hasMore,
      folders: response.folders.map(toFolderData),
      path: response.path.map(toFolderData),
    };
  },

  getFileCounts: async (
    search?: string,
  ): Promise<{ total: number; images: number; documents: number; trash: number }> => {
    const client = getClient();
    const response = await client.getFileCounts(
      { search: search || "" },
    );

    return {
      total: response.total,
      images: response.images,
      documents: response.documents,
      trash: response.trash,
    };
  },

  uploadFile: async ({ file, folderUuid }: { file: File; folderUuid: string }): Promise<FileData> => {
    // 1. The backend signs a PUT URL for this exact name, size and type
    const client = getClient();
    const ticket = await client.createUploadUrl(
      {
        filename: file.name,
        size: BigInt(file.size),
        contentType: file.type || "application/octet-stream",
        folderUuid,
      },
    );

    if (!ticket.success) {
      throw new Error(ticket.message || "Upload failed");
    }

    // 2. The file goes straight to the storage, not through the backend.
    // No Authorization header: the URL signature is the credential.
    const response = await fetch(toSameOrigin(ticket.uploadUrl), {
      method: "PUT",
      headers: { "Content-Type": ticket.contentType },
      body: file,
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }

    // 3. Only a confirmed upload is listed (the backend checks the stored size)
    const confirmation = await client.confirmUpload({ uuid: ticket.uuid });
    if (!confirmation.success) {
      throw new Error(confirmation.message || "Upload failed");
    }

    return {
      uuid: ticket.uuid,
      filename: file.name,
      object_name: "",
      size: file.size,
      last_modified: Date.now(),
      file_url: "",
      deleted_at: 0,
      folder_uuid: folderUuid,
    };
  },

  deleteFile: async (
    uuid: string,
  ): Promise<{ success: boolean; message: string }> => {
    const client = getClient();
    const response = await client.deleteFile(
      { uuid },
    );
    return { success: response.success, message: response.message };
  },

  createFolder: async ({ name, parentUuid }: { name: string; parentUuid: string }): Promise<FolderData> => {
    const response = await getClient().createFolder({ name, parentUuid });
    if (!response.success || !response.folder) {
      throw new Error(response.message || "Could not create the folder");
    }
    return toFolderData(response.folder);
  },

  renameFolder: ({ uuid, name }: { uuid: string; name: string }) =>
    operation(getClient().renameFolder({ uuid, name })),

  // Moves the folder and everything in it to the trash
  deleteFolder: (uuid: string) => operation(getClient().deleteFolder({ uuid })),

  restoreFolder: (uuid: string) => operation(getClient().restoreFolder({ uuid })),

  purgeFolder: (uuid: string) => operation(getClient().purgeFolder({ uuid })),

  // folderUuid empty: the root
  moveFile: ({ uuid, folderUuid }: { uuid: string; folderUuid: string }) =>
    operation(getClient().moveFile({ uuid, folderUuid })),

  moveFolder: ({ uuid, folderUuid }: { uuid: string; folderUuid: string }) =>
    operation(getClient().moveFolder({ uuid, folderUuid })),

  restoreFile: async (uuid: string): Promise<{ success: boolean; message: string }> => {
    const response = await getClient().restoreFile({ uuid });
    return { success: response.success, message: response.message };
  },

  // Deletes a file in the trash for good
  purgeFile: async (uuid: string): Promise<{ success: boolean; message: string }> => {
    const response = await getClient().purgeFile({ uuid });
    return { success: response.success, message: response.message };
  },

  emptyTrash: async (): Promise<{ success: boolean; message: string }> => {
    const response = await getClient().emptyTrash({});
    return { success: response.success, message: response.message };
  },

  renameFile: async (
    uuid: string,
    newFilename: string,
  ): Promise<{ success: boolean; message: string }> => {
    const client = getClient();
    const response = await client.renameFile(
      { uuid, newFilename },
    );
    return { success: response.success, message: response.message };
  },

  // URL to display the file in the page. The backend only allows inline display for
  // safe types (see previewKind) and forces their Content-Type.
  getPreviewUrl: async (uuid: string): Promise<string> => {
    const client = getClient();
    const response = await client.getDownloadUrl({ uuid, inline: true });

    if (!response.success) {
      throw new Error(response.message || "Preview failed");
    }
    return toSameOrigin(response.url);
  },

  downloadFile: async (uuid: string): Promise<void> => {
    const client = getClient();
    const response = await client.getDownloadUrl(
      { uuid, inline: false },
    );

    if (!response.success) {
      throw new Error(response.message || "Download failed");
    }

    // The storage answers with "Content-Disposition: attachment": the browser
    // streams the file to disk instead of keeping it in memory.
    const a = document.createElement("a");
    a.href = toSameOrigin(response.url);
    document.body.appendChild(a);
    a.click();
    a.remove();
  },
};

// Helper functions for file display
export const getFileIcon = (filename: string): string => {
  const ext = filename.split(".").pop()?.toLowerCase();
  const iconMap: Record<string, string> = {
    pdf: "📄",
    doc: "📝",
    docx: "📝",
    txt: "📝",
    jpg: "🖼️",
    jpeg: "🖼️",
    png: "🖼️",
    gif: "🖼️",
    svg: "🖼️",
    mp4: "🎥",
    avi: "🎥",
    mov: "🎥",
    mp3: "🎵",
    wav: "🎵",
    zip: "📦",
    rar: "📦",
    tar: "📦",
    gz: "📦",
  };
  return iconMap[ext || ""] || "📎";
};

export const isImageFile = (filename: string): boolean =>
  previewKind(filename) === "image";

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) {
    return "0 Bytes";
  }
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

export const formatDate = (timestamp: number): string => {
  try {
    const date = new Date(timestamp);
    return date.toLocaleDateString() + " " + date.toLocaleTimeString();
  } catch {
    return "Invalid Date";
  }
};

export type PreviewKind = "image" | "pdf" | "video" | "audio" | "text";

// Same list as the backend's inlineContentType: other files (HTML, SVG...) are
// only ever downloaded, as they could run scripts in the app's origin.
const PREVIEW_KINDS: Record<string, PreviewKind> = {
  jpg: "image",
  jpeg: "image",
  png: "image",
  gif: "image",
  webp: "image",
  bmp: "image",
  avif: "image",
  pdf: "pdf",
  mp4: "video",
  m4v: "video",
  webm: "video",
  mp3: "audio",
  m4a: "audio",
  ogg: "audio",
  oga: "audio",
  wav: "audio",
  flac: "audio",
  txt: "text",
  log: "text",
  md: "text",
  csv: "text",
};

export const previewKind = (filename: string): PreviewKind | null => {
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  return PREVIEW_KINDS[ext] ?? null;
};

const toShareLinkData = (link: {
  uuid: string;
  token: string;
  createdAt: bigint;
  expiresAt: bigint;
  hasPassword: boolean;
  downloadCount: number;
  lastAccessAt: bigint;
}): ShareLinkData => ({
  uuid: link.uuid,
  token: link.token,
  created_at: Number(link.createdAt),
  expires_at: Number(link.expiresAt),
  has_password: link.hasPassword,
  download_count: link.downloadCount,
  last_access_at: Number(link.lastAccessAt),
});

// Public address of a share link
export const shareUrl = (token: string): string => `${globalThis.location.origin}/s/${token}`;

export const shareApi = {
  // expiresInDays 0: never; password empty: none
  create: async ({
    fileUuid,
    expiresInDays,
    password,
  }: {
    fileUuid: string;
    expiresInDays: number;
    password: string;
  }): Promise<ShareLinkData> => {
    const response = await getClient().createShareLink({ fileUuid, expiresInDays, password });
    if (!response.success || !response.link) {
      throw new Error(response.message || "Could not create the link");
    }
    return toShareLinkData(response.link);
  },

  list: async (fileUuid: string): Promise<ShareLinkData[]> => {
    const response = await getClient().listShareLinks({ uuid: fileUuid });
    if (!response.success) {
      throw new Error(response.message || "Could not load the links");
    }
    return response.links.map(toShareLinkData);
  },

  revoke: (uuid: string) => operation(getClient().revokeShareLink({ uuid })),
};

export const adminApi = {
  usage: async (): Promise<{ users: UserUsageData[]; totalBytes: number }> => {
    const response = await getClient().getUsageStats({});
    if (!response.success) {
      throw new Error(response.message || "Could not load the statistics");
    }
    return {
      totalBytes: Number(response.totalBytes),
      users: response.users.map((user) => ({
        username: user.username,
        files: Number(user.files),
        bytes: Number(user.bytes),
        trash_files: Number(user.trashFiles),
        trash_bytes: Number(user.trashBytes),
        folders: Number(user.folders),
        share_links: Number(user.shareLinks),
      })),
    };
  },
};

// Share links opened without an account: plain REST, no token
export class ShareAccessError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const publicShare = (token: string) => `/api/public/shares/${encodeURIComponent(token)}`;

export const publicShareApi = {
  view: async (token: string): Promise<PublicSharedFile> => {
    const response = await fetch(publicShare(token));
    if (!response.ok) {
      throw new ShareAccessError("This link does not work", response.status);
    }
    return response.json();
  },

  // Same-origin URL of the file, to display it (inline) or download it
  accessUrl: async (token: string, password: string, inline: boolean): Promise<string> => {
    const response = await fetch(`${publicShare(token)}/access`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, inline }),
    });
    if (!response.ok) {
      throw new ShareAccessError(
        response.status === 403 ? "Wrong password" : response.status === 429 ? "Too many attempts, try again in a minute" : "This link does not work",
        response.status,
      );
    }
    const { url } = (await response.json()) as { url: string };
    return toSameOrigin(url);
  },
};
