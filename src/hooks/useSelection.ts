import type { DraggedItem } from "@/lib/dragItems";
import { useState } from "react";

/**
 * Items selected in one view. A selection only holds in the view (`context`) it was made
 * in, and only for the items still shown there (`shown`): items trashed or moved one by one
 * meanwhile drop out of it.
 */
export function useSelection(context: string, shown: DraggedItem[]) {
  const [selection, setSelection] = useState<{ context: string; items: Map<string, DraggedItem> }>({
    context: "",
    items: new Map(),
  });

  const shownIds = new Set(shown.map((item) => item.uuid));
  const selectedItems =
    selection.context === context ? [...selection.items.values()].filter((item) => shownIds.has(item.uuid)) : [];

  const clear = () => setSelection({ context: "", items: new Map() });
  const toggle = (item: DraggedItem) =>
    setSelection((current) => {
      const items = new Map(current.context === context ? current.items : []);
      if (items.has(item.uuid)) {
        items.delete(item.uuid);
      } else {
        items.set(item.uuid, item);
      }
      return { context, items };
    });
  const selectAll = () => setSelection({ context, items: new Map(shown.map((item) => [item.uuid, item])) });

  return { selectedItems, clear, toggle, selectAll };
}
