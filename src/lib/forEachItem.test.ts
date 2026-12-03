import { describe, expect, it } from "vitest";
import "@/i18n";
import { forEachItem } from "./forEachItem";

const items = [
  { uuid: "a", name: "a.txt", isFolder: false },
  { uuid: "b", name: "b.txt", isFolder: false },
  { uuid: "c", name: "Docs", isFolder: true },
];

describe("forEachItem", () => {
  it("resolves to the number of items when all succeed", async () => {
    await expect(forEachItem(items, async () => undefined)).resolves.toBe(3);
  });

  it("runs every item even when some fail, and summarizes the failures", async () => {
    const done: string[] = [];
    const run = forEachItem(items, async (item) => {
      done.push(item.uuid);
      if (item.uuid !== "a") {
        throw new Error("Refused");
      }
    });

    await expect(run).rejects.toThrow(/2.*3.*Refused/);
    expect(done).toEqual(["a", "b", "c"]);
  });

  it("gives the reason alone for a single item", async () => {
    await expect(
      forEachItem([items[0]], async () => {
        throw new Error("Refused");
      }),
    ).rejects.toThrow(/^Refused$/);
  });
});
