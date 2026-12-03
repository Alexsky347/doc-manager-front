import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { FilterTabs } from "./FilterTabs";

const counts = { total: 5, images: 2, documents: 3, trash: 1 };

describe("FilterTabs", () => {
  afterEach(cleanup);

  it("tells which filter is on without relying on color", async () => {
    await i18n.changeLanguage("en");
    render(<FilterTabs filter="images" counts={counts} onChange={() => {}} onEmptyTrash={() => {}} />);

    expect(screen.getByRole("button", { name: /Images/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: /All files/ }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByRole("button", { name: "Empty trash" })).toBeNull();
  });

  it("offers to empty the trash only when it has items", async () => {
    await i18n.changeLanguage("en");
    const onEmptyTrash = vi.fn();
    render(<FilterTabs filter="trash" counts={counts} onChange={() => {}} onEmptyTrash={onEmptyTrash} />);

    fireEvent.click(screen.getByRole("button", { name: "Empty trash" }));
    expect(onEmptyTrash).toHaveBeenCalledOnce();
  });
});
