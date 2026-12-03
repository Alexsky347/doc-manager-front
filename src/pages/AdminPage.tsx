import { UserMenu } from "@/components/UserMenu";
import { Button } from "@/components/ui/button";
import { adminApi, formatFileSize } from "@/services/fileService";
import { Code, ConnectError } from "@connectrpc/connect";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

/**
 * Storage used by each user. The backend only answers to the admin role.
 */
export default function AdminPage() {
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery({ queryKey: ["admin-usage"], queryFn: adminApi.usage });

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("admin.title")}</h1>
          <p className="text-muted-foreground">{t("admin.subtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" className="md:h-11">
            <Link to="/">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t("admin.back")}
            </Link>
          </Button>
          <UserMenu />
        </div>
      </div>

      {isLoading && <Loader2 className="mx-auto h-8 w-8 animate-spin" />}
      {error && (
        <p className="text-red-600">
          {ConnectError.from(error).code === Code.PermissionDenied
            ? t("admin.forbidden")
            : error.message}
        </p>
      )}
      {data && (
        <>
          <p className="mb-4 text-lg">
            {t("admin.total")} <span className="font-semibold">{formatFileSize(data.totalBytes)}</span>
          </p>
          <div className="overflow-x-auto rounded border">
            {/* Scrolls inside its frame on narrow screens instead of wrapping every cell */}
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-3">{t("admin.user")}</th>
                  <th className="p-3 text-right">{t("admin.files")}</th>
                  <th className="p-3 text-right">{t("admin.size")}</th>
                  <th className="p-3 text-right">{t("admin.inTrash")}</th>
                  <th className="p-3 text-right">{t("admin.folders")}</th>
                  <th className="p-3 text-right">{t("admin.links")}</th>
                </tr>
              </thead>
              <tbody>
                {data.users.map((user) => (
                  <tr key={user.username} className="border-t">
                    <td className="p-3 font-medium">{user.username}</td>
                    <td className="p-3 text-right">{user.files}</td>
                    <td className="p-3 text-right">{formatFileSize(user.bytes)}</td>
                    <td className="p-3 text-right">
                      {user.trash_files} ({formatFileSize(user.trash_bytes)})
                    </td>
                    <td className="p-3 text-right">{user.folders}</td>
                    <td className="p-3 text-right">{user.share_links}</td>
                  </tr>
                ))}
                {data.users.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-3 text-center text-muted-foreground">
                      {t("admin.none")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
