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
import { formatDate, shareApi, shareUrl } from "@/services/fileService";
import type { FileData } from "@/types/file";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Link2, Loader2, Lock, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useState } from "react";

// Days before the link expires, 0 for never
const EXPIRY_CHOICES = [1, 7, 30, 0];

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
  const revokeLink = useMutation({ mutationFn: shareApi.revoke, onSuccess: refresh });

  const copy = async (token: string) => {
    await navigator.clipboard.writeText(shareUrl(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const close = () => {
    createLink.reset();
    setPassword("");
    onClose();
  };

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
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{t("share.expiresAfter")}</span>
            {EXPIRY_CHOICES.map((days) => (
              <Button
                key={days}
                type="button"
                size="sm"
                variant={expiresInDays === days ? "default" : "outline"}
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
            />
          </div>
          {createLink.error && <p className="text-sm text-red-600">{createLink.error.message}</p>}
          <Button type="submit" disabled={createLink.isPending}>
            <Link2 className="mr-2 h-4 w-4" />
            {createLink.isPending ? t("share.creating") : t("share.create")}
          </Button>
        </form>

        <div className="max-h-72 space-y-2 overflow-y-auto">
          {links.isLoading && <Loader2 className="mx-auto h-6 w-6 animate-spin" />}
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
                    {link.has_password && <Lock className="mr-1 inline h-3 w-3" />}
                    {expired
                      ? t("share.expired")
                      : link.expires_at > 0
                        ? t("share.expires", { date: formatDate(link.expires_at) })
                        : t("share.neverExpires")}
                    {` · ${t("share.downloads", { count: link.download_count })}`}
                  </p>
                </div>
                {!expired && (
                  <Button size="sm" variant="outline" onClick={() => copy(link.token)} title={t("share.copy")}>
                    {copiedToken === link.token ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => revokeLink.mutate(link.uuid)}
                  disabled={revokeLink.isPending}
                  title={t("share.revoke")}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
