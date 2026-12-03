import { FileTypeIcon } from "@/components/FileTypeIcon";
import { PreviewBody } from "@/components/PreviewDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate, formatFileSize, publicShareApi } from "@/services/fileService";
import type { PublicSharedFile } from "@/types/file";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Download, Eye, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

/**
 * A share link opened by anyone, without an account. Behind a password, the file is only
 * described once the password is right.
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

  const unlock = useMutation({
    mutationFn: () => publicShareApi.unlock(token, password),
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
        <Loader2 className="h-10 w-10 animate-spin" aria-label={t("common.pleaseWait")} />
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

  const file: PublicSharedFile = unlock.data ?? shared.data;
  if (file.filename === null) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 p-4">
        <div className="flex items-center gap-3">
          <Lock className="h-8 w-8 shrink-0 text-muted-foreground" aria-hidden="true" />
          <h1 className="text-2xl font-bold">{t("public.protectedTitle")}</h1>
        </div>
        <p className="text-muted-foreground">{t("public.protectedText")}</p>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            unlock.mutate();
          }}
        >
          <Input
            type="password"
            placeholder={t("public.password")}
            aria-label={t("public.password")}
            aria-invalid={unlock.isError}
            aria-describedby={unlock.isError ? "unlock-error" : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <Button type="submit" disabled={unlock.isPending || password === ""}>
            {t("public.unlock")}
          </Button>
        </form>
        {unlock.error && (
          <p id="unlock-error" className="text-sm text-red-600" role="alert">
            {unlock.error.message}
          </p>
        )}
      </div>
    );
  }

  const filename = file.filename;
  const size = file.size ?? 0;

  return (
    <div className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 p-4 py-10">
      <div className="flex items-center gap-4">
        <FileTypeIcon filename={filename} className="h-12 w-12 shrink-0" />
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold" title={filename}>
            {filename}
          </h1>
          <p className="text-sm text-muted-foreground">
            {formatFileSize(size)}
            {file.expiresAt && ` · ${t("public.expires", { date: formatDate(Date.parse(file.expiresAt)) })}`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <Button type="button" disabled={access.isPending} onClick={() => access.mutate({ inline: false })}>
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          {t("common.download")}
        </Button>
        {file.previewable && !previewUrl && (
          <Button type="button" variant="outline" disabled={access.isPending} onClick={() => access.mutate({ inline: true })}>
            <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
            {t("common.preview")}
          </Button>
        )}
      </div>
      {access.error && (
        <p className="text-sm text-red-600" role="alert">
          {access.error.message}
        </p>
      )}

      {previewUrl && (
        <div className="flex flex-col items-center gap-2">
          <PreviewBody file={{ uuid: token, filename, size }} url={previewUrl} />
        </div>
      )}
    </div>
  );
}
