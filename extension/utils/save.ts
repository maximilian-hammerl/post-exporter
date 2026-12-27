/** In milliseconds. The browser needs the content until it has started to save it */
const RELEASE_DELAY = 60_000;

/** Saves a file to the downloads of the user */
export function saveFile(content: Blob, name: string): void {
  const link = document.createElement<'a'>('a');
  link.href = URL.createObjectURL(content);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), RELEASE_DELAY);
}
