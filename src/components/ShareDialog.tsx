import { DeleteDialog } from "@/components/DeleteDialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { errorMessage } from "@/lib/errors";
import { formatDate, shareApi, shareUrl } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Link2, Loader2, Lock, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// Days before the link expires, 0 for never
const EXPIRY_CHOICES = [1, 7, 30, 0];
// How long the "copied" mark stays on a link
const COPIED_MARK_MS = 2000;

interface ShareDialogProps {
  readonly file: FileData | null;
  readonly onClose: () => void;
}

/**
 * Public links of a file: create one (expiry, optional password), copy, revoke.
 */
export function ShareDialog({ file, onClose }: Readonly<ShareDialogProps>) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [password, setPassword] = useState("");
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  // Link waiting for the user to confirm its revocation
  const [revokingUuid, setRevokingUuid] = useState<string | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const links = useQuery({
    queryKey: ["share-links", file?.uuid],
    // Expiry is evaluated when the links are loaded
    queryFn: () =>
      shareApi.list(file!.uuid).then((list) =>
        list.map((link) => ({ ...link, expired: link.expires_at > 0 && link.expires_at <= Date.now() })),
      ),
    enabled: file !== null,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["share-links", file?.uuid] });

  const createLink = useMutation({
    mutationFn: shareApi.create,
    onSuccess: () => {
      setPassword("");
      refresh();
    },
  });
  const revokeLink = useMutation({
    mutationFn: shareApi.revoke,
    onSuccess: () => {
      setRevokingUuid(null);
      refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const copy = async (token: string) => {
    try {
      // Rejected outside HTTPS, or when the browser denies the permission
      await navigator.clipboard.writeText(shareUrl(token));
    } catch (error) {
      toast.error(errorMessage(error, t("share.copyFailed")));
      return;
    }
    setCopiedToken(token);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopiedToken(null), COPIED_MARK_MS);
  };

  const close = () => {
    createLink.reset();
    setPassword("");
    onClose();
  };

  const createError = createLink.error ? errorMessage(createLink.error) : null;

  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{t("share.title", { name: file?.filename })}</DialogTitle>
          <DialogDescription>{t("share.description")}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-3 rounded border p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (file) {
              createLink.mutate({ fileUuid: file.uuid, expiresInDays, password });
            }
          }}
        >
          <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby="share-expiry-label">
            <span id="share-expiry-label" className="text-sm font-medium">{t("share.expiresAfter")}</span>
            {EXPIRY_CHOICES.map((days) => (
              <Button
                key={days}
                type="button"
                size="sm"
                variant={expiresInDays === days ? "default" : "outline"}
                aria-pressed={expiresInDays === days}
                onClick={() => setExpiresInDays(days)}
              >
                {days > 0 ? t("share.days", { count: days }) : t("share.never")}
              </Button>
            ))}
          </div>
          <div className="space-y-1">
            <Label htmlFor="share-password">{t("share.password")}</Label>
            <Input
              id="share-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={createError !== null}
              aria-describedby={createError ? "share-create-error" : undefined}
            />
          </div>
          {createError && (
            <p id="share-create-error" className="text-sm text-red-600" role="alert">
              {createError}
            </p>
          )}
          <Button type="submit" disabled={createLink.isPending}>
            <Link2 className="mr-2 h-4 w-4" aria-hidden="true" />
            {createLink.isPending ? t("share.creating") : t("share.create")}
          </Button>
        </form>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {links.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label={t("common.pleaseWait")} />}
          {links.isError && (
            <p className="text-sm text-red-600" role="alert">{errorMessage(links.error)}</p>
          )}
          {links.data?.length === 0 && <p className="text-sm text-muted-foreground">{t("share.none")}</p>}
          {links.data?.map((link) => {
            const { expired } = link;
            return (
              <div key={link.uuid} className="flex items-center gap-2 rounded border p-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-mono text-xs ${expired ? "text-muted-foreground line-through" : ""}`}>
                    {shareUrl(link.token)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {link.has_password && (
                      <>
                        <Lock className="mr-1 inline h-3 w-3" aria-hidden="true" />
                        <span className="sr-only">{t("share.protected")} · </span>
                      </>
                    )}
                    {expired
                      ? t("share.expired")
                      : link.expires_at > 0
                        ? t("share.expires", { date: formatDate(link.expires_at) })
                        : t("share.neverExpires")}
                    {` · ${t("share.downloads", { count: link.download_count })}`}
                  </p>
                </div>
                {!expired && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copy(link.token)}
                    title={t("share.copy")}
                    aria-label={t("share.copy")}
                  >
                    {copiedToken === link.token ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setRevokingUuid(link.uuid)}
                  disabled={revokeLink.isPending}
                  title={t("share.revoke")}
                  aria-label={t("share.revoke")}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            );
          })}
        </div>
        <p className="sr-only" aria-live="polite">
          {copiedToken ? t("share.copied") : ""}
        </p>
      </DialogContent>

      <DeleteDialog
        open={revokingUuid !== null}
        onOpenChange={(open) => !open && setRevokingUuid(null)}
        onConfirm={() => revokingUuid && revokeLink.mutate(revokingUuid)}
        title={t("share.revokeTitle")}
        description={t("share.revokeText")}
        confirmLabel={t("share.revoke")}
        isLoading={revokeLink.isPending}
      />
    </Dialog>
  );
}
