/** How many bytes at the start of a page can contain its encoding, according to the HTML standard */
const START_LENGTH = 1024;

/**
 * Turns the bytes of a page into text. Old forums may not use UTF-8.
 *
 * @param contentType As sent by the server, for example `text/html; charset=ISO-8859-1`
 */
export function decodeHtml(bytes: Uint8Array<ArrayBuffer>, contentType: string): string {
  const start = new TextDecoder('latin1').decode(bytes.subarray(0, START_LENGTH));
  const decoder =
    createDecoder(/charset=["']?([\w-]+)/i.exec(contentType)?.[1]) ??
    createDecoder(/<meta[^>]+charset=["']?([\w-]+)/i.exec(start)?.[1]) ??
    new TextDecoder();

  return decoder.decode(bytes);
}

/** Returns nothing if the encoding does not exist, because browsers ignore such names as well */
function createDecoder(encoding: string | undefined): TextDecoder | undefined {
  try {
    return encoding ? new TextDecoder(encoding) : undefined;
  } catch {
    return undefined;
  }
}
