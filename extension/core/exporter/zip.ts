import { downloadZip } from 'client-zip';

export type ExportFile = {
  /** For example `Kochen Gruppe/Suppe Thema.html`. Creates the folders as well */
  path: string;
  content: string | Blob;
};

/**
 * Creates a ZIP file. This is the only place that uses `client-zip`, so that it can be replaced easily.
 *
 * @param files Are requested one after another, so they can be created while the ZIP file is being written
 */
export function createZip(files: AsyncIterable<ExportFile>): Promise<Blob> {
  // Only compresses text, because images are already compressed
  return downloadZip(createEntries(files), { compress: ['text/*'] }).blob();
}

async function* createEntries(
  files: AsyncIterable<ExportFile>,
): AsyncGenerator<{ name: string; input: string | Blob }> {
  for await (const { path, content } of files) {
    yield { name: path, input: content };
  }
}
