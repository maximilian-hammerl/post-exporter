import type { Post } from '../scraper/post';
import { cleanTitle } from './path';

/** An image of a thread. Neither path has a file extension, because only the download tells the type */
export type ThreadImage = {
  url: URL;
  /** For example `Kochen Gruppe/Suppe Thema/001-002-Topf` */
  path: string;
  /** Leads from the HTML file of the thread to the image, for example `./Suppe%20Thema/001-002-Topf` */
  source: string;
};

/** Together with the title of the group and thread, the path must not get too long for Windows */
const MAX_DESCRIPTION_LENGTH = 30;

/** SVG is missing on purpose: it can contain code, which would run if someone opens the file */
const EXTENSIONS = new Map<string, string>([
  ['image/avif', 'avif'],
  ['image/bmp', 'bmp'],
  ['image/gif', 'gif'],
  ['image/jpeg', 'jpg'],
  ['image/jpg', 'jpg'],
  ['image/png', 'png'],
  ['image/vnd.microsoft.icon', 'ico'],
  ['image/webp', 'webp'],
  ['image/x-icon', 'ico'],
]);

/**
 * Finds all images of a thread, also those of other websites. Images that appear several times, such as smileys, are only
 * returned once.
 *
 * @param posts Oldest first. The names contain their numbers
 * @param threadPath Path of the thread's file, without file extension
 * @param useFolder Whether the images get their own folder. Otherwise, their names start with the name of the file
 */
export function findImages(
  posts: Post[],
  threadUrl: URL,
  threadPath: string,
  useFolder: boolean,
): ThreadImage[] {
  const images = new Map<string, ThreadImage>();
  const start = `${threadPath}${useFolder ? '/' : '-'}`;
  const folder = threadPath.slice(0, threadPath.lastIndexOf('/') + 1);

  for (const [postIndex, { content }] of posts.entries()) {
    for (const [imageIndex, image] of [
      ...content.querySelectorAll<HTMLImageElement>('img'),
    ].entries()) {
      const url = findImageUrl(image, threadUrl);

      if (url && !images.has(url.href)) {
        const description = describe(image);
        const name = `${pad(postIndex + 1)}-${pad(imageIndex + 1)}${description && `-${description}`}`;
        const path = `${start}${name}`;

        images.set(url.href, { url, path, source: createSource(path.slice(folder.length)) });
      }
    }
  }

  return [...images.values()];
}

/** Yooco's pages and actions, for example `/logout.do`. Loading them as an image could change something in the forum */
const PAGE_OR_ACTION = /\.(do|html)(;|$)/i;

/** Whether an image is hosted by the forum or Yooco */
export function isFromForum(imageUrl: URL, forumUrl: URL): boolean {
  return imageUrl.hostname === forumUrl.hostname || /(^|\.)yooco\.de$/.test(imageUrl.hostname);
}

/** Finds the address from which an image can be downloaded */
export function findImageUrl(image: Element, baseUrl: URL): URL | undefined {
  const source = image.getAttribute('src')?.trim();

  if (!source || !URL.canParse(source, baseUrl)) {
    return undefined;
  }

  const url = new URL(source, baseUrl);

  // "%2Edo" means the same as ".do"
  const path = url.pathname.replaceAll(/%[0-7][\da-f]/gi, (code) => decodeURIComponent(code));

  if (!/^https?:$/.test(url.protocol) || (isFromForum(url, baseUrl) && PAGE_OR_ACTION.test(path))) {
    return undefined;
  }

  // Does not change which image it is, so this finds more that are the same
  url.hash = '';
  // Old posts still use http. The extension only has access to https, except for the forum itself
  url.protocol = url.hostname === baseUrl.hostname ? baseUrl.protocol : 'https:';

  return url;
}

/**
 * Finds the file extension of a downloaded image. Returns nothing if it is not an image, for example an error page.
 *
 * @param contentType As sent by the server, for example `image/png` or `image/png; charset=utf-8`
 */
export function findImageExtension(contentType: string): string | undefined {
  return EXTENSIONS.get(contentType.split(';')[0]!.trim().toLowerCase());
}

/** Yooco often uses the original file name as description. Its ending would appear twice */
function describe(image: Element): string {
  const description = (image.getAttribute('alt') ?? '')
    .trim()
    .replace(/\.(avif|bmp|gif|ico|jpe?g|png|webp)$/i, '');

  return cleanTitle(description, MAX_DESCRIPTION_LENGTH);
}

function pad(number: number): string {
  return String(number).padStart(3, '0');
}

/** Characters such as "#" have a special meaning in addresses */
function createSource(path: string): string {
  const names = path.split('/').map<string>((name) => encodeURIComponent(name));

  return `./${names.join('/')}`;
}
