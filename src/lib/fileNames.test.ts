import { describe, expect, it } from "vitest";
import { splitExtension } from "./fileNames";

describe("splitExtension", () => {
  it("splits at the last dot", () => {
    expect(splitExtension("report.final.pdf")).toEqual({ name: "report.final", extension: ".pdf" });
  });

  it("keeps names without extension whole, and a leading dot in the name", () => {
    expect(splitExtension("README")).toEqual({ name: "README", extension: "" });
    expect(splitExtension(".env")).toEqual({ name: ".env", extension: "" });
  });
});
