import { normalizeSpaces } from '../scraper/text';
import { resolveAddress } from './address';
import type { Labels } from './label';

/** Browsers do not show the content of these elements */
export function isInvisible(element: Element): boolean {
  return ['script', 'style', 'template'].includes(element.localName);
}

/** All smileys of Yooco are in this folder. Uploaded images are not */
export function isSmiley(element: Element): boolean {
  return (
    element.localName === 'img' && (element.getAttribute('src') ?? '').includes('/images/smilies/')
  );
}

/** Creates for example `[Smiley: biggrin]`, or `[Smiley]` because the forum's own smileys only have random names */
export function describeSmiley(smiley: Element, labels: Labels): string {
  const fileName = /\/([a-z_-]+)\.\w+$/i.exec(smiley.getAttribute('src') ?? '')?.[1];
  const name = normalizeSpaces(smiley.getAttribute('alt') ?? '') || fileName;

  return name ? `[${labels.smiley}: ${name}]` : `[${labels.smiley}]`;
}

/**
 * Whether it embeds a video, audio or another file. An `object` without address can contain an `embed` with one. Only if it
 * does not, a `param` counts, which old videos have.
 */
export function isMedia(element: Element): boolean {
  return (
    ['iframe', 'video', 'audio', 'embed'].includes(element.localName) ||
    (element.localName === 'object' && element.hasAttribute('data')) ||
    (element.matches('object > param:is([name=movie i], [name=src i])') &&
      !element.parentElement?.querySelector<HTMLEmbedElement>('embed'))
  );
}

export function getMediaName(media: Element, labels: Labels): string {
  switch (media.localName) {
    case 'audio':
      return labels.audio;
    case 'embed':
    case 'object':
    case 'param':
      return labels.file;
    default:
      return labels.video;
  }
}

export function findMediaAddress(media: Element, baseUrl: URL): string | undefined {
  const source =
    media.getAttribute('src') ??
    media.getAttribute('data') ??
    media.querySelector<HTMLSourceElement>('source')?.getAttribute('src') ??
    media.getAttribute('value');
  const address = resolveAddress(source?.trim() || 'about:blank', baseUrl);

  return /^https?:/.test(address) ? findYouTubePage(address) : undefined;
}

/** Embedded YouTube videos only work within a website, so this finds their own page. Keeps all other addresses */
function findYouTubePage(address: string): string {
  if (!URL.canParse(address)) {
    return address;
  }

  const { hostname, pathname, searchParams } = new URL(address);
  const id = /^\/embed\/([\w-]+)$/.exec(pathname)?.[1];

  if (
    !id ||
    !/^(www\.)?youtube(-nocookie)?\.com$/.test(hostname) ||
    // Playlists and live streams have no ID of a video here
    ['videoseries', 'live_stream'].includes(id) ||
    searchParams.has('list')
  ) {
    return address;
  }

  const page = new URL('https://www.youtube.com/watch');
  page.searchParams.set('v', id);
  const start = searchParams.get('start');

  if (start) {
    page.searchParams.set('t', start);
  }

  return page.href;
}
