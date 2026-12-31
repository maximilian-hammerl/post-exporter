import { findHiddenAddress, findLinkAddress, resolveAddress } from './address';
import {
  describeSmiley,
  findMediaAddress,
  getMediaName,
  isInvisible,
  isMedia,
  isSmiley,
} from './element';
import { findForumImageUrl } from './image';
import type { Labels } from './label';

/** Of all other elements, only the content is kept */
const ELEMENTS = new Set<string>(
  (
    'a abbr address article aside b bdi bdo big blockquote br caption center cite code col colgroup dd del ' +
    'details dfn div dl dt em figcaption figure font footer h1 h2 h3 h4 h5 h6 header hr i img ins kbd li main ' +
    'mark nav ol p pre q rp rt ruby s samp section small span strike strong sub summary sup table tbody td ' +
    'tfoot th thead time tr tt u ul var wbr'
  ).split(' '),
);

/** Addresses are missing here, because they need to be checked */
const ATTRIBUTES = new Set<string>(
  (
    'align alt bgcolor border cellpadding cellspacing color colspan dir face height lang reversed rowspan ' +
    'size start title type valign value width'
  ).split(' '),
);

/** Yooco's own boxes. All other classes have no meaning outside the forum */
const CLASSES = new Set<string>(['quote', 'code']);

/**
 * Browsers split some styles into several, such as `white-space` into `white-space-collapse` and `text-wrap-mode`.
 * Without for example `position`, `display` or `text-shadow`, posts can neither cover other posts nor hide something.
 */
const STYLES = new RegExp(
  '^(background-color|clear|color|float|height|letter-spacing|line-height|max-width|vertical-align|width|' +
    'white-space(-collapse)?|text-wrap-mode|alignment-baseline|baseline-(shift|source)|' +
    'text-decoration(-line|-style|-color)?|text-indent|text-transform|' +
    '(border|font|list-style|margin|padding|text-align)(-.+)?)$',
);

/** Lines that are closer together than this would overlap */
const SAFE_LINE_HEIGHT = /^(normal|[1-9][\d.]*|[1-9]\d{2,}(\.\d+)?%)$/;

/** Leads from the original address of an image to its saved copy */
export type SavedImages = ReadonlyMap<string, string>;

type Options = {
  /** Address of the page with the content, because links and images can be relative to it */
  baseUrl: URL;
  /** Whether to keep images. Smileys are replaced by text, because they are part of a sentence */
  includeImages: boolean;
  savedImages: SavedImages;
  labels: Labels;
};

/**
 * Copies what someone wrote with its formatting, but nothing that could run code. Images are the only thing that is
 * still loaded, also from other websites.
 * Only copies what is known to be safe, because there are too many ways to hide code in HTML.
 *
 * @param page The page that the copy is for. Must not be a page that is open, as it would load the images
 */
export function copySafely(content: Element, page: Document, options: Options): DocumentFragment {
  const { baseUrl, includeImages, savedImages, labels } = options;

  function copyChildren(source: Node, target: Node): void {
    for (const child of source.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        target.appendChild<Text>(page.createTextNode(child.nodeValue ?? ''));
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        copyElement(child as Element, target);
      }
    }
  }

  function copyElement(source: Element, target: Node): void {
    if (isInvisible(source)) {
      return;
    }

    if (isMedia(source)) {
      target.appendChild<DocumentFragment>(createMediaLink(source));
    } else if (source.localName === 'img' && !includeImages) {
      if (isSmiley(source)) {
        target.appendChild<Text>(page.createTextNode(describeSmiley(source, labels)));
      }
    } else if (ELEMENTS.has(source.localName)) {
      const copy = page.createElement(source.localName);
      copyAttributes(source, copy);
      copyStyles(source, copy);
      copyChildren(source, copy);

      // Without its image, a link can be empty
      if (
        copy.localName === 'a' &&
        copy.textContent.trim() === '' &&
        !copy.querySelector<HTMLImageElement>('img')
      ) {
        copy.textContent = findHiddenAddress(source, baseUrl) ?? '';
      }

      target.appendChild<HTMLElement>(copy);
    } else {
      copyChildren(source, target);
    }
  }

  function copyAttributes(source: Element, copy: HTMLElement): void {
    for (const { name, value } of source.attributes) {
      if (ATTRIBUTES.has(name)) {
        copy.setAttribute(name, value);
      }
    }

    const classes = [...source.classList].filter((name) => CLASSES.has(name));

    if (classes.length > 0) {
      copy.className = classes.join(' ');
    }

    const address =
      copy.localName === 'a'
        ? findLinkAddress(source, baseUrl)
        : findImageAddress(source, baseUrl, savedImages);

    if (address) {
      copy.setAttribute(copy.localName === 'a' ? 'href' : 'src', address);
    }
  }

  /** Creates for example `[Video unter https://…]` with a link, because players would contact other websites */
  function createMediaLink(media: Element): DocumentFragment {
    const fragment = page.createDocumentFragment();
    const address = findMediaAddress(media, baseUrl);
    const name = getMediaName(media, labels);

    if (address) {
      const link = page.createElement<'a'>('a');
      link.href = address;
      link.textContent = address;
      fragment.append(`[${name} ${labels.at} `, link, ']');
    } else {
      fragment.append(`[${name}]`);
    }

    return fragment;
  }

  const fragment = page.createDocumentFragment();
  copyChildren(content, fragment);

  return fragment;
}

/** Images without a saved copy keep their original address */
function findImageAddress(
  image: Element,
  baseUrl: URL,
  savedImages: SavedImages,
): string | undefined {
  const source = image.getAttribute('src')?.trim();

  if (image.localName !== 'img' || !source) {
    return undefined;
  }

  const savedImage = savedImages.get(findForumImageUrl(image, baseUrl)?.href ?? '');

  if (savedImage) {
    return savedImage;
  }

  const address = resolveAddress(source, baseUrl);

  return /^(https?:|data:image\/)/.test(address) ? address : undefined;
}

function copyStyles(source: Element, copy: HTMLElement): void {
  const { style } = source as HTMLElement;

  for (const name of style) {
    const value = style.getPropertyValue(name);

    if (isSafeStyle(name, value)) {
      // Text that does not fit into a fixed height would cover what follows
      const safeName = name === 'height' && copy.localName !== 'img' ? 'min-height' : name;
      copy.style.setProperty(safeName, value);
    }
  }
}

function isSafeStyle(name: string, value: string): boolean {
  // Addresses would load something
  if (!STYLES.test(name) || /url\(/i.test(value)) {
    return false;
  }

  if (name === 'line-height') {
    return SAFE_LINE_HEIGHT.test(value);
  }

  // Negative distances could move a post over another one
  return !/^(margin|text-indent)/.test(name) || !value.includes('-');
}
