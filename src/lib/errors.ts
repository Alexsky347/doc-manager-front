import { Code, ConnectError } from "@connectrpc/connect";

/**
 * Message to show to the user for a failed action. Messages from the backend (refusals
 * such as "A folder named ... already exists") are shown as is; transport errors, whose
 * raw text comes from the proxy, get a readable one.
 */
export function errorMessage(error: unknown, fallback = "Something went wrong"): string {
  if (error instanceof ConnectError) {
    switch (error.code) {
      case Code.Unavailable:
      case Code.DeadlineExceeded:
        return "The server cannot be reached. Try again in a moment.";
      case Code.PermissionDenied:
        return "You are not allowed to do this.";
      case Code.Unauthenticated:
        return "Your session has expired. Please sign in again.";
      default:
        return fallback;
    }
  }
  if (error instanceof TypeError) {
    // fetch() network failure
    return "The server cannot be reached. Try again in a moment.";
  }
  return error instanceof Error && error.message ? error.message : fallback;
}
