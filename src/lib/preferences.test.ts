import { afterEach, describe, expect, it, vi } from "vitest";
import { readPreference, savePreference } from "./preferences";

describe("preferences", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("reads back a saved value that is allowed", () => {
    savePreference("view-mode", "list");
    expect(readPreference("view-mode", ["grid", "list"], "grid")).toBe("list");
  });

  it("falls back on unknown values and missing storage", () => {
    savePreference("view-mode", "table");
    expect(readPreference("view-mode", ["grid", "list"], "grid")).toBe("grid");

    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("Blocked");
    });
    expect(readPreference("view-mode", ["grid", "list"], "grid")).toBe("grid");
  });
});
