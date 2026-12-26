import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import { createHtml } from './html';
import { findImageExtension, findImages } from './image';
import type { Labels } from './label';
import type { ContentOptions, FileOptions } from './option';
import type { ThreadPath } from './path';
import { createTxt } from './txt';
import type { ExportFile } from './zip';

/**
 * Downloads an image. The type of the result has to be the content type that the server sent. Has to fail if the server
 * reports an error, because the answer can still contain an image.
 *
 * Is called for all images of a thread at once, so it has to limit how many are downloaded at the same time.
 */
export type LoadImage = (url: URL) => Promise<Blob>;

export type MissingImage = {
  url: URL;
  reason: string;
};

export type ThreadFiles = {
  files: ExportFile[];
  /** Images that could not be saved. HTML files contain their original address instead */
  missingImages: MissingImage[];
};

/** Creates all files of one thread: HTML, TXT and images */
export async function createThreadFiles(
  { group, thread, path }: ThreadPath,
  posts: Result<Post>,
  options: ContentOptions & FileOptions,
  labels: Labels,
  loadImage: LoadImage,
): Promise<ThreadFiles> {
  const images =
    options.images && options.saveImages
      ? findImages(posts.items, thread.url, path, options.useImageFolder)
      : [];
  const files: ExportFile[] = [];
  const savedImages = new Map<string, string>();
  const missingImages: MissingImage[] = [];

  // Waits for all, so that one missing image does not stop the export
  const downloads = await Promise.allSettled(
    images.map(({ url }) => downloadImage(url, loadImage)),
  );

  for (const [index, image] of images.entries()) {
    const download = downloads[index]!;

    if (download.status === 'fulfilled') {
      const { content, extension } = download.value;
      files.push({ path: `${image.path}.${extension}`, content });
      savedImages.set(image.url.href, `${image.source}.${extension}`);
    } else {
      const error: unknown = download.reason;
      const reason = error instanceof Error ? error.message : String(error);
      missingImages.push({ url: image.url, reason });
    }
  }

  if (options.html) {
    const content = createHtml(group, thread, posts, options, labels, savedImages);
    files.push({ path: `${path}.html`, content });
  }

  if (options.txt) {
    files.push({ path: `${path}.txt`, content: createTxt(group, thread, posts, options, labels) });
  }

  return { files, missingImages };
}

/** Downloads an image and makes sure that it can be saved */
async function downloadImage(
  url: URL,
  loadImage: LoadImage,
): Promise<{ content: Blob; extension: string }> {
  const content = await loadImage(url);
  const extension = findImageExtension(content.type);

  if (!extension) {
    throw new Error(`Files of the type "${content.type}" are not saved as images`);
  }

  if (content.size === 0) {
    throw new Error('The image is empty');
  }

  return { content, extension };
}
