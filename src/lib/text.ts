// Share of undecodable characters above which bytes are not shown as text. Text in another
// encoding than UTF-8 (accents in Latin-1...) stays well below it.
const MAX_INVALID_CHAR_RATIO = 0.1;

/**
 * Whether bytes look like text: no NUL byte (always present in images, archives, PDFs...)
 * and few characters that are not valid UTF-8.
 */
export function looksLikeText(bytes: Uint8Array): boolean {
  if (bytes.includes(0)) {
    return false;
  }
  const text = new TextDecoder("utf-8").decode(bytes);
  const invalid = text.split("�").length - 1;
  return text.length === 0 || invalid / text.length <= MAX_INVALID_CHAR_RATIO;
}
