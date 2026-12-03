import { describe, expect, it } from "vitest";
import { canMoveTo } from "./dragItems";

describe("canMoveTo", () => {
  it("refuses the folder the items are already in, the root included", () => {
    expect(canMoveTo("f1", "f1")).toBe(false);
    expect(canMoveTo("", "")).toBe(false);
  });

  it("accepts any other folder", () => {
    expect(canMoveTo("", "f1")).toBe(true);
    expect(canMoveTo("f2", "f1")).toBe(true);
  });

  it("accepts every folder, the root included, for items from different folders", () => {
    expect(canMoveTo("", null)).toBe(true);
    expect(canMoveTo("f1", null)).toBe(true);
  });
});
