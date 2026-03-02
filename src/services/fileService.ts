import { FileService } from "@/generated/file_service_pb";
import type { FileData } from "@/types/file";
import { createClient } from "@connectrpc/connect";
import { createGrpcWebTransport } from "@connectrpc/connect-web";

const transport = createGrpcWebTransport({
  baseUrl: "/backend",
  useBinaryFormat: true,
});

const getClient = () => createClient(FileService, transport);

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem("auth_access_token");
  return {
    ...(token && { Authorization: `Bearer ${token}` }),
  };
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
      { headers: getAuthHeaders() },
    );

    const files = response.files.map((f) => ({
      uuid: f.uuid,
      filename: f.filename,
      object_name: f.objectName,
      size: Number(f.size),
      last_modified: Number(f.lastModified),
      file_url: f.fileUrl.replace(
        import.meta.env.VITE_FILE_SERVER || "http://localhost:9010",
        "",
      ),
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
      { headers: getAuthHeaders() },
    );

    return {
      total: response.total,
      images: response.images,
      documents: response.documents,
    };
  },

  uploadFile: async (file: File): Promise<FileData> => {
    const base64Content = await fileToBase64(file);
    const client = getClient();
    const response = await client.uploadFile(
      { filename: file.name, content: base64Content },
      { headers: getAuthHeaders() },
    );

    if (!response.success) {
      throw new Error(response.message || "Upload failed");
    }

    return {
      uuid: "",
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
      { headers: getAuthHeaders() },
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
      { headers: getAuthHeaders() },
    );
    return { success: response.success, message: response.message };
  },

  downloadFile: async (fileUrl: string, filename: string): Promise<void> => {
    // Pre-signed URLs are self-authenticating — no Authorization header needed.
    // Sending one causes RustFS/S3 to return InvalidRequest.
    const response = await fetch(fileUrl);

    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    const blob = await response.blob();
    const url = globalThis.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    globalThis.URL.revokeObjectURL(url);
    a.remove();
  },
};

// Helper function to convert File to base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // Remove the data URL prefix (e.g., "data:image/png;base64,")
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
  });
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
