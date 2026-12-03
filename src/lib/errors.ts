import i18n from "@/i18n";
import { Code, ConnectError } from "@connectrpc/connect";

/**
 * Message to show to the user for a failed action. Messages from the backend (refusals
 * such as "A folder named ... already exists") are shown as is; transport errors, whose
 * raw text comes from the proxy, get a readable one.
 */
export function errorMessage(error: unknown, fallback?: string): string {
  const otherwise = fallback ?? i18n.t("errors.generic");
  if (error instanceof ConnectError) {
    switch (error.code) {
      case Code.Unavailable:
      case Code.DeadlineExceeded:
        return i18n.t("errors.unreachable");
      case Code.PermissionDenied:
        return i18n.t("errors.forbidden");
      case Code.Unauthenticated:
        return i18n.t("errors.sessionExpired");
      default:
        return otherwise;
    }
  }
  if (error instanceof TypeError) {
    // fetch() network failure
    return i18n.t("errors.unreachable");
  }
  return error instanceof Error && error.message ? error.message : otherwise;
}
