import { FileService } from "@/generated/file_service_pb";
import type { FileData, FolderData, PublicSharedFile, ShareLinkData, UserUsageData } from "@/types/file";
import i18n from "@/i18n";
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
    throw new Error(response.message || i18n.t("errors.generic"));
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

// XMLHttpRequest rather than fetch: fetch does not report upload progress
const putWithProgress = (
  url: string,
  file: File,
  contentType: string,
  onProgress?: (loaded: number) => void,
  signal?: AbortSignal,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    signal?.addEventListener("abort", () => request.abort(), { once: true });
    request.onabort = () => reject(signal?.reason ?? new DOMException("Upload cancelled", "AbortError"));
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", contentType);
    request.upload.onprogress = (event) => onProgress?.(event.loaded);
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`${i18n.t("toast.uploadFailed")} (HTTP ${request.status})`));
    request.onerror = () => reject(new Error(i18n.t("errors.unreachable")));
    request.send(file);
  });

export const fileApi = {
  listFiles: async (
    params: {
      search?: string;
      filter?: string;
      lastUuid?: string;
      limit?: number;
      trash?: boolean;
      folderUuid?: string;
      // newest (default), oldest, name, name_desc, largest, smallest
      sort?: string;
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
        sort: params.sort || "newest",
      },
    );

    const files = response.files.map((f) => ({
      uuid: f.uuid,
      filename: f.filename,
      object_name: f.objectName,
      size: Number(f.size),
      last_modified: Number(f.lastModified),
      file_url: toSameOrigin(f.fileUrl),
      thumbnail_url: f.thumbnailUrl ? toSameOrigin(f.thumbnailUrl) : "",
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

  uploadFile: async ({
    file,
    folderUuid,
    onProgress,
    signal,
  }: {
    file: File;
    folderUuid: string;
    // Bytes sent so far, during the transfer to the storage
    onProgress?: (loaded: number) => void;
    // Cancels the upload until the file is stored: the promise then rejects with the signal's reason
    signal?: AbortSignal;
  }): Promise<FileData> => {
    // 1. The backend signs a PUT URL for this exact name, size and type
    const client = getClient();
    const ticket = await client.createUploadUrl(
      {
        filename: file.name,
        size: BigInt(file.size),
        contentType: file.type || "application/octet-stream",
        folderUuid,
      },
      { signal },
    );

    if (!ticket.success) {
      throw new Error(ticket.message || i18n.t("errors.generic"));
    }

    // 2. The file goes straight to the storage, not through the backend.
    // No Authorization header: the URL signature is the credential.
    await putWithProgress(toSameOrigin(ticket.uploadUrl), file, ticket.contentType, onProgress, signal);

    // 3. Only a confirmed upload is listed (the backend checks the stored size)
    const confirmation = await client.confirmUpload({ uuid: ticket.uuid });
    if (!confirmation.success) {
      throw new Error(confirmation.message || i18n.t("errors.generic"));
    }

    return {
      uuid: ticket.uuid,
      filename: file.name,
      object_name: "",
      size: file.size,
      last_modified: Date.now(),
      file_url: "",
      thumbnail_url: "",
      deleted_at: 0,
      folder_uuid: folderUuid,
    };
  },

  // Moves the file to the trash
  deleteFile: (uuid: string) => operation(getClient().deleteFile({ uuid })),

  createFolder: async ({ name, parentUuid }: { name: string; parentUuid: string }): Promise<FolderData> => {
    const response = await getClient().createFolder({ name, parentUuid });
    if (!response.success || !response.folder) {
      throw new Error(response.message || i18n.t("errors.generic"));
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

  restoreFile: (uuid: string) => operation(getClient().restoreFile({ uuid })),

  // Deletes a file in the trash for good
  purgeFile: (uuid: string) => operation(getClient().purgeFile({ uuid })),

  emptyTrash: () => operation(getClient().emptyTrash({})),

  renameFile: (uuid: string, newFilename: string) => operation(getClient().renameFile({ uuid, newFilename })),

  // URL to display the file in the page. The backend only allows inline display for
  // safe types (see previewKind) and forces their Content-Type.
  getPreviewUrl: async (uuid: string): Promise<string> => {
    const client = getClient();
    const response = await client.getDownloadUrl({ uuid, inline: true });

    if (!response.success) {
      throw new Error(response.message || i18n.t("errors.generic"));
    }
    return toSameOrigin(response.url);
  },

  downloadFile: async (uuid: string): Promise<void> => {
    const client = getClient();
    const response = await client.getDownloadUrl(
      { uuid, inline: false },
    );

    if (!response.success) {
      throw new Error(response.message || i18n.t("errors.generic"));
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
export const isImageFile = (filename: string): boolean =>
  previewKind(filename) === "image";

export const formatFileSize = (bytes: number): string => {
  const units = [i18n.t("units.bytes"), i18n.t("units.kb"), i18n.t("units.mb"), i18n.t("units.gb")];
  if (bytes === 0) {
    return `0 ${units[0]}`;
  }
  const k = 1024;
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 2 }).format(bytes / Math.pow(k, i));
  return `${value} ${units[i]}`;
};

export const formatDate = (timestamp: number): string => {
  try {
    const date = new Date(timestamp);
    return date.toLocaleString(i18n.language);
  } catch {
    return "";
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
      throw new Error(response.message || i18n.t("errors.generic"));
    }
    return toShareLinkData(response.link);
  },

  list: async (fileUuid: string): Promise<ShareLinkData[]> => {
    const response = await getClient().listShareLinks({ uuid: fileUuid });
    if (!response.success) {
      throw new Error(response.message || i18n.t("errors.generic"));
    }
    return response.links.map(toShareLinkData);
  },

  revoke: (uuid: string) => operation(getClient().revokeShareLink({ uuid })),
};

export const adminApi = {
  usage: async (): Promise<{ users: UserUsageData[]; totalBytes: number }> => {
    const response = await getClient().getUsageStats({});
    if (!response.success) {
      throw new Error(response.message || i18n.t("errors.generic"));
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

const postWithPassword = async (url: string, body: { password: string; inline?: boolean }): Promise<Response> => {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new ShareAccessError(
      response.status === 403
        ? i18n.t("public.wrongPassword")
        : response.status === 429
          ? i18n.t("public.tooManyAttempts")
          : i18n.t("public.notWorking"),
      response.status,
    );
  }
  return response;
};

export const publicShareApi = {
  view: async (token: string): Promise<PublicSharedFile> => {
    const response = await fetch(publicShare(token));
    if (!response.ok) {
      throw new ShareAccessError(i18n.t("public.notWorking"), response.status);
    }
    return response.json();
  },

  // The file of a password-protected link, described in full once the password is right
  unlock: async (token: string, password: string): Promise<PublicSharedFile> => {
    const response = await postWithPassword(`${publicShare(token)}/unlock`, { password });
    return response.json();
  },

  // Same-origin URL of the file, to display it (inline) or download it
  accessUrl: async (token: string, password: string, inline: boolean): Promise<string> => {
    const response = await postWithPassword(`${publicShare(token)}/access`, { password, inline });
    const { url } = (await response.json()) as { url: string };
    return toSameOrigin(url);
  },
};

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

// "3 hours ago", "yesterday"...; the exact date belongs in a title attribute
export const formatRelativeDate = (timestamp: number, now = Date.now()): string => {
  const seconds = Math.round((timestamp - now) / 1000);
  const format = new Intl.RelativeTimeFormat(i18n.language, { numeric: "auto" });
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= unitSeconds) {
      return format.format(Math.round(seconds / unitSeconds), unit);
    }
  }
  return format.format(0, "minute");
};
