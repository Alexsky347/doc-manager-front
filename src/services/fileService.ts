import { FileService } from "@/generated/file_service_pb";
import type { FileData } from "@/types/file";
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

// Presigned URLs point to the storage address the backend signed for. The browser
// reaches it through the same-origin /file-uploads proxy (Vite in dev, nginx in
// the container), which forwards to that address with its Host header, so the
// signature stays valid and no CORS is needed.
const toSameOrigin = (url: string): string => {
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
    } = {},
  ): Promise<{ files: FileData[]; hasMore: boolean }> => {
    const client = getClient();
    const response = await client.listUserFiles(
      {
        search: params.search || "",
        filter: params.filter || "all",
        lastUuid: params.lastUuid || "",
        limit: params.limit || 20,
      },
    );

    const files = response.files.map((f) => ({
      uuid: f.uuid,
      filename: f.filename,
      object_name: f.objectName,
      size: Number(f.size),
      last_modified: Number(f.lastModified),
      file_url: toSameOrigin(f.fileUrl),
    }));

    return {
      files,
      hasMore: response.hasMore,
    };
  },

  getFileCounts: async (
    search?: string,
  ): Promise<{ total: number; images: number; documents: number }> => {
    const client = getClient();
    const response = await client.getFileCounts(
      { search: search || "" },
    );

    return {
      total: response.total,
      images: response.images,
      documents: response.documents,
    };
  },

  uploadFile: async (file: File): Promise<FileData> => {
    // 1. The backend signs a PUT URL for this exact name, size and type
    const client = getClient();
    const ticket = await client.createUploadUrl(
      {
        filename: file.name,
        size: BigInt(file.size),
        contentType: file.type || "application/octet-stream",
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

    return {
      uuid: ticket.uuid,
      filename: file.name,
      object_name: "",
      size: file.size,
      last_modified: Date.now(),
      file_url: "",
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

export const isImageFile = (filename: string): boolean => {
  const ext = filename.split(".").pop()?.toLowerCase();
  return ["jpg", "jpeg", "png", "gif", "svg", "webp", "bmp"].includes(
    ext || "",
  );
};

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
