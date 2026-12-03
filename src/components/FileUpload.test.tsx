import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import { FileUpload } from "./FileUpload";

describe("FileUpload", () => {
  afterEach(cleanup);

  it("has a single control, which opens the file picker once", async () => {
    await i18n.changeLanguage("en");
    const click = vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(() => {});
    render(<FileUpload onFilesSelected={() => {}} />);

    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Select files" }));
    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();
  });

  it("passes dropped files on", () => {
    const onFilesSelected = vi.fn();
    const { container } = render(<FileUpload onFilesSelected={onFilesSelected} />);
    const file = new File(["x"], "a.txt");

    fireEvent.drop(container.firstElementChild!, { dataTransfer: { files: [file] } });
    expect(onFilesSelected).toHaveBeenCalledWith([file]);
  });
});
