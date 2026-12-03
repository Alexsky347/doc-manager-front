import { FileTypeIcon } from "@/components/FileTypeIcon";
import { PreviewBody } from "@/components/PreviewDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatFileSize, publicShareApi } from "@/services/fileService";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Eye, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

/**
 * A share link opened by anyone, without an account.
 */
export default function PublicSharePage() {
  const { t } = useTranslation();
  const { token = "" } = useParams();
  const [password, setPassword] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const shared = useQuery({
    queryKey: ["public-share", token],
    queryFn: () => publicShareApi.view(token),
    retry: false,
  });

  const access = useMutation({
    mutationFn: ({ inline }: { inline: boolean }) => publicShareApi.accessUrl(token, password, inline),
    onSuccess: (url, { inline }) => {
      if (inline) {
        setPreviewUrl(url);
        return;
      }
      // The storage answers with "Content-Disposition: attachment": a download, not a navigation
      const a = document.createElement("a");
      a.href = url;
      document.body.appendChild(a);
      a.click();
      a.remove();
    },
  });

  if (shared.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin" />
      </div>
    );
  }

  if (shared.isError || !shared.data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 p-4 text-center">
        <h1 className="text-2xl font-bold">{t("public.unavailableTitle")}</h1>
        <p className="text-muted-foreground">{t("public.unavailableText")}</p>
      </div>
    );
  }

  const file = shared.data;
  const needsPassword = file.passwordRequired && !previewUrl;

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 p-4 py-10">
      <div className="flex items-center gap-4">
        <FileTypeIcon filename={file.filename} className="h-12 w-12 shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold" title={file.filename}>
            {file.filename}
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatFileSize(file.size)}
            {file.expiresAt && ` · ${t("public.expires", { date: formatDate(Date.parse(file.expiresAt)) })}`}
          </p>
        </div>
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          access.mutate({ inline: false });
        }}
      >
        {needsPassword && (
          <div className="flex min-w-60 flex-1 items-center gap-2">
            <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
            <Input
              type="password"
              placeholder={t("public.password")}
              aria-label={t("public.password")}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
        )}
        <Button type="submit" disabled={access.isPending}>
          <Download className="mr-2 h-4 w-4" />
          {t("common.download")}
        </Button>
        {file.previewable && !previewUrl && (
          <Button type="button" variant="outline" disabled={access.isPending} onClick={() => access.mutate({ inline: true })}>
            <Eye className="mr-2 h-4 w-4" />
            {t("common.preview")}
          </Button>
        )}
      </form>
      {access.error && (
        <p className="text-sm text-red-600" role="alert">
          {access.error.message}
        </p>
      )}

      {previewUrl && (
        <div className="flex flex-col items-center gap-2">
          <PreviewBody file={{ uuid: token, filename: file.filename, size: file.size }} url={previewUrl} />
        </div>
      )}
    </div>
  );
}
