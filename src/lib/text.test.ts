import { describe, expect, it } from "vitest";
import { looksLikeText } from "./text";

const bytes = (text: string) => new TextEncoder().encode(text);

describe("looksLikeText", () => {
  it("accepts UTF-8 text and empty files", () => {
    expect(looksLikeText(bytes("Hello, café ☕\nline 2"))).toBe(true);
    expect(looksLikeText(new Uint8Array())).toBe(true);
  });

  it("accepts Latin-1 text, with a few undecodable accents", () => {
    // "Fiche élève" in Latin-1: é and è are not valid UTF-8 alone
    const latin1 = Uint8Array.from([..."Fiche "].map((c) => c.charCodeAt(0)).concat([0xe9, 0x6c, 0xe8, 0x76, 0x65]));
    const text = new Uint8Array([...bytes("Some longer text around it. "), ...latin1, ...bytes(" More plain text here.")]);
    expect(looksLikeText(text)).toBe(true);
  });

  it("refuses binary content", () => {
    expect(looksLikeText(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x1a]))).toBe(false);
    expect(looksLikeText(Uint8Array.from({ length: 100 }, (_, i) => 0x80 + (i % 64)))).toBe(false);
  });
});
