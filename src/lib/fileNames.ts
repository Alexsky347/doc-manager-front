/**
 * Name without the extension, and the extension with its dot ("" when there is none; a
 * leading dot, as in ".env", is part of the name).
 */
export function splitExtension(filename: string): { name: string; extension: string } {
  const lastDotIndex = filename.lastIndexOf(".");
  if (lastDotIndex <= 0) {
    return { name: filename, extension: "" };
  }
  return {
    name: filename.substring(0, lastDotIndex),
    extension: filename.substring(lastDotIndex),
  };
}
