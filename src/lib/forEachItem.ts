import i18n from "@/i18n";
import type { DraggedItem } from "@/lib/dragItems";
import { errorMessage } from "@/lib/errors";

/**
 * Runs an operation on every item, all of them even when some fail. Resolves to the number
 * of items; rejects with a summary when any failed.
 */
export async function forEachItem(
  items: DraggedItem[],
  operation: (item: DraggedItem) => Promise<unknown>,
): Promise<number> {
  const results = await Promise.allSettled(items.map(operation));
  const failures = results.filter((result): result is PromiseRejectedResult => result.status === "rejected");
  if (failures.length > 0) {
    const reason = errorMessage(failures[0].reason);
    throw new Error(
      items.length === 1 ? reason : i18n.t("errors.partial", { failed: failures.length, total: items.length, reason }),
    );
  }
  return items.length;
}
