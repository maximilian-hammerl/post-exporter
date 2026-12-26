import { normalizeSpaces } from '../scraper/text';
import type { Labels } from './label';

/** Elements that start on a new line. All others are part of the surrounding line, for example bold text */
const BLOCKS = new Set(
  (
    'address article aside blockquote center dd details div dl dt fieldset figcaption figure footer form ' +
    'h1 h2 h3 h4 h5 h6 header li main nav ol p pre section summary table tbody td tfoot th thead tr ul'
  ).split(' '),
);

const IGNORED = new Set(['script', 'style', 'template']);

const VIDEOS = new Set(['iframe', 'video']);

const DIVIDING_LINE = '---';

type Options = {
  /** Address of the page with the content, because images can be relative to it */
  baseUrl: URL;
  /** Whether to mention images. Smileys are always mentioned, because they are part of the text */
  images: boolean;
  labels: Labels;
};

/** Converts HTML to lines of text without formatting. Keeps empty lines, but never more than one in a row */
export function convertToLines(content: Element, options: Options): string[] {
  const lines = [''];
  // An image gets a line of its own, but a line break after it must not create an empty line
  let isAfterImage = false;
  // Start of the current list item, for example `1. `. What follows belongs on the same line
  let listMarker = '';

  function breakLine(): void {
    lines.push('');
    isAfterImage = false;
  }

  /** Unlike a line break, blocks do not create empty lines */
  function startBlock(): void {
    const line = lines.at(-1);

    if (line !== '' && line !== listMarker) {
      breakLine();
    }
  }

  /** Adds text that gets a line of its own */
  function appendBlock(text: string): void {
    startBlock();
    lines[lines.length - 1] += text;
  }

  function append(text: string): void {
    if (isAfterImage && text.trim() !== '') {
      breakLine();
    }

    const line = lines.at(-1) ?? '';
    // Like in a browser, spaces at the beginning of a line or after another space are not visible
    lines[lines.length - 1] =
      line + (line === '' || line.endsWith(' ') ? text.replace(/^ /, '') : text);
  }

  function appendPreformatted(text: string): void {
    for (const [index, line] of text.split('\n').entries()) {
      if (index > 0 || (isAfterImage && line !== '')) {
        breakLine();
      }

      lines[lines.length - 1] += line;
    }
  }

  function visit(node: Node, isPreformatted: boolean): void {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue ?? '';

      if (isPreformatted) {
        appendPreformatted(text);
      } else {
        // Keeps non-breaking spaces for now, because editors use them to create empty paragraphs
        append(text.replaceAll(/[ \t\n\r\f]+/g, ' '));
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      visitElement(node as Element, isPreformatted);
    }
  }

  function visitElement(element: Element, isPreformatted: boolean): void {
    const name = element.localName;

    if (IGNORED.has(name)) {
      return;
    }

    if (name === 'br') {
      breakLine();
    } else if (isSmiley(element)) {
      append(describeSmiley(element, options.labels));
    } else if (name === 'img') {
      if (options.images) {
        appendBlock(describeImage(element, options));
        isAfterImage = true;
      }
    } else if (name === 'hr') {
      appendBlock(DIVIDING_LINE);
      breakLine();
    } else if (VIDEOS.has(name)) {
      appendBlock(describe(options.labels.video, findVideoSource(element), options));
      breakLine();
    } else if (name === 'li') {
      visitListItem(element, isPreformatted);
    } else {
      const isBlock = BLOCKS.has(name);

      if (isBlock) {
        startBlock();
      }

      visitChildren(element, isPreformatted || name === 'pre');

      if (name === 'a') {
        appendAddress(element);
      }

      if (isBlock) {
        startBlock();
      }
    }
  }

  function visitChildren(element: Element, isPreformatted: boolean): void {
    for (const child of element.childNodes) {
      visit(child, isPreformatted);
    }
  }

  function visitListItem(element: Element, isPreformatted: boolean): void {
    startBlock();
    listMarker = createListMarker(element);
    lines[lines.length - 1] = listMarker;

    visitChildren(element, isPreformatted);

    // Nothing follows the marker of an empty item
    if (lines.at(-1) === listMarker) {
      lines[lines.length - 1] = '';
    }

    listMarker = '';
    startBlock();
  }

  /** Adds the address of a link after its text, for example `hier (https://…)` */
  function appendAddress(link: Element): void {
    const address = findHiddenAddress(link, options.baseUrl);

    if (address) {
      // The text of a link can end with a space, which then belongs after the address
      append(lines.at(-1)?.endsWith(' ') ? `(${address}) ` : ` (${address})`);
    }
  }

  visitElement(content, false);

  return removeEmptyLines(lines.map((line) => line.replaceAll('\u00A0', ' ').trimEnd()));
}

/** Removes empty lines at the beginning and end, and all but one in a row */
function removeEmptyLines(lines: string[]): string[] {
  const end = lines.findLastIndex((line) => line !== '') + 1;

  return lines
    .slice(0, end)
    .filter((line, index) => line !== '' || (index > 0 && lines[index - 1] !== ''));
}

/** Creates for example `2. ` or `- ` */
function createListMarker(item: Element): string {
  const list = item.parentElement;

  if (list?.localName !== 'ol') {
    return '- ';
  }

  const items = [...list.children].filter((child) => child.localName === 'li');

  return `${(list as HTMLOListElement).start + items.indexOf(item)}. `;
}

/** Finds the address of a link if its text and images do not already show it */
function findHiddenAddress(link: Element, baseUrl: URL): string | undefined {
  const target = link.getAttribute('href')?.trim() ?? '';
  const text = link.textContent.trim();
  const image = link.querySelector('img');

  // Links within the same page lead nowhere in a file, and nobody can see links without content
  if (target === '' || target.startsWith('#') || (text === '' && !image)) {
    return undefined;
  }

  const address = resolve(target, baseUrl);

  if (!/^(https?|mailto):/.test(address)) {
    return undefined;
  }

  const isImageAddress = image && resolve(image.getAttribute('src') ?? '', baseUrl) === address;
  // The original can contain special characters such as "ü", which are encoded in the address
  const isInText = [target, address].some(
    (shown) => URL.canParse(shown) && text.includes(shorten(shown)),
  );

  return isImageAddress || isInText ? undefined : address;
}

/** Removes what people often leave out, for example `https://www.` */
function shorten(address: string): string {
  return address.replace(/^(https?:\/\/(www\.)?|mailto:)/, '').replace(/\/$/, '');
}

/** All smileys of Yooco are in this folder. Uploaded images are not */
function isSmiley(element: Element): boolean {
  return (
    element.localName === 'img' && (element.getAttribute('src') ?? '').includes('/images/smilies/')
  );
}

/** Creates for example `[Smiley: biggrin]`, or `[Smiley]` because the forum's own smileys only have random names */
function describeSmiley(smiley: Element, labels: Labels): string {
  const fileName = /\/([a-z_-]+)\.\w+$/i.exec(smiley.getAttribute('src') ?? '')?.[1];
  const name = normalizeSpaces(smiley.getAttribute('alt') ?? '') || fileName;

  return name ? `[${labels.smiley}: ${name}]` : `[${labels.smiley}]`;
}

function findVideoSource(video: Element): string {
  return (
    video.getAttribute('src') ??
    video.querySelector('source')?.getAttribute('src') ??
    ''
  ).trim();
}

function describeImage(image: Element, options: Options): string {
  const name = normalizeSpaces(image.getAttribute('alt') ?? '') || options.labels.image;

  return describe(name, image.getAttribute('src')?.trim() ?? '', options);
}

/** Creates for example `[Haus.jpg unter https://…]` or `[Bild unter https://…]` */
function describe(name: string, source: string, { baseUrl, labels }: Options): string {
  // The address can also contain the whole image, which would be thousands of characters
  if (source === '' || source.startsWith('data:')) {
    return `[${name}]`;
  }

  return `[${name} ${labels.at} ${resolve(source, baseUrl)}]`;
}

/** Makes an address complete, so that it also works outside the forum */
function resolve(address: string, baseUrl: URL): string {
  return URL.canParse(address, baseUrl) ? new URL(address, baseUrl).href : address;
}
