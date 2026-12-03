import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DraggedItem } from "@/lib/dragItems";
import { useSelection } from "./useSelection";

const a: DraggedItem = { uuid: "a", name: "a.txt", isFolder: false };
const b: DraggedItem = { uuid: "b", name: "b.txt", isFolder: false };
const folder: DraggedItem = { uuid: "f", name: "Docs", isFolder: true };

describe("useSelection", () => {
  it("toggles items and selects every shown item", () => {
    const { result } = renderHook(() => useSelection("root", [folder, a, b]));

    act(() => result.current.toggle(a));
    expect(result.current.selectedItems).toEqual([a]);
    act(() => result.current.toggle(a));
    expect(result.current.selectedItems).toEqual([]);

    act(() => result.current.selectAll());
    expect(result.current.selectedItems).toEqual([folder, a, b]);
  });

  it("drops items that are no longer shown, such as items trashed one by one", () => {
    const { result, rerender } = renderHook(({ shown }) => useSelection("root", shown), {
      initialProps: { shown: [a, b] },
    });
    act(() => result.current.selectAll());

    rerender({ shown: [b] });
    expect(result.current.selectedItems).toEqual([b]);
  });

  it("only holds in the view it was made in", () => {
    const { result, rerender } = renderHook(({ context }) => useSelection(context, [a, b]), {
      initialProps: { context: "root" },
    });
    act(() => result.current.toggle(a));

    rerender({ context: "folder-1" });
    expect(result.current.selectedItems).toEqual([]);
  });
});
