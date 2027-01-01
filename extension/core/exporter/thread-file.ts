import { ConnectionLostError } from '../connection/error';
import { describeError } from '../describe-error';
import { reportProblem } from '../problem';
import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import { createDocx } from './docx';
import { createHtml } from './html';
import { findImageExtension, findImages, isFromForum } from './image';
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
  /** Images that could not be saved. HTML and Word files contain their original address instead */
  missingImages: MissingImage[];
};

/**
 * Creates all files of one thread: HTML, Word, TXT and images. Word files also contain the images themselves.
 *
 * A missing image does not stop it, but a lost connection does. Otherwise, all remaining images would be missing.
 */
export async function createThreadFiles(
  { group, thread, path }: ThreadPath,
  posts: Result<Post>,
  options: ContentOptions & FileOptions,
  labels: Labels,
  loadImage: LoadImage,
): Promise<ThreadFiles> {
  const images = findImages(posts.items, thread.url, path, options.useImageFolder).filter(
    ({ url }) =>
      options.imageHandling === 'downloadAll' ||
      (options.imageHandling === 'downloadFromForum' && isFromForum(url, thread.url)),
  );
  const files: ExportFile[] = [];
  // Leads from their original address to the saved copy, for HTML files
  const savedImages = new Map<string, string>();
  // By their original address, for Word files, which contain the images themselves
  const downloadedImages = new Map<string, Blob>();
  const missingImages: MissingImage[] = [];

  const downloads = await Promise.all<Download>(
    images.map<Promise<Download>>(({ url }) => downloadImage(url, loadImage, labels)),
  );

  for (const [index, image] of images.entries()) {
    const download = downloads[index]!;

    if ('reason' in download) {
      missingImages.push({ url: image.url, reason: download.reason });
    } else {
      files.push({ path: `${image.path}.${download.extension}`, content: download.content });
      savedImages.set(image.url.href, `${image.source}.${download.extension}`);
      downloadedImages.set(image.url.href, download.content);
    }
  }

  if (options.createHtmlFiles) {
    const content = createHtml(group, thread, posts, options, labels, savedImages);
    files.push({ path: `${path}.html`, content });
  }

  if (options.createDocxFiles) {
    const content = await createDocx(group, thread, posts, options, labels, downloadedImages);
    files.push({ path: `${path}.docx`, content });
  }

  if (options.createTxtFiles) {
    files.push({ path: `${path}.txt`, content: createTxt(group, thread, posts, options, labels) });
  }

  return { files, missingImages };
}

type Download = { content: Blob; extension: string } | { reason: string };

/** Downloads an image, or tells why it cannot be saved. Only fails if the connection is lost */
async function downloadImage(url: URL, loadImage: LoadImage, labels: Labels): Promise<Download> {
  try {
    const content = await loadImage(url);
    const extension = findImageExtension(content.type);

    if (!extension) {
      reportProblem(`Not an image, but "${content.type}"`, url);

      return { reason: labels.noImage(content.type) };
    }

    if (content.size === 0) {
      reportProblem('Empty image', url);

      return { reason: labels.emptyImage };
    }

    return { content, extension };
  } catch (error) {
    if (error instanceof ConnectionLostError) {
      throw error;
    }

    reportProblem(error, url);

    return { reason: describeError(error, labels) };
  }
}
