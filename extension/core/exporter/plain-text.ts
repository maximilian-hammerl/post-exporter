import { normalizeSpaces } from '../scraper/text';
import { findHiddenAddress, resolveAddress } from './address';
import {
  describeSmiley,
  findMediaAddress,
  getMediaName,
  isInvisible,
  isMedia,
  isSmiley,
} from './element';
import type { Labels } from './label';

/** Elements that start on a new line. All others are part of the surrounding line, for example bold text */
const BLOCKS = new Set<string>(
  (
    'address article aside blockquote center dd details div dl dt fieldset figcaption figure footer form ' +
    'h1 h2 h3 h4 h5 h6 header li main nav ol p pre section summary table tbody td tfoot th thead tr ul'
  ).split(' '),
);

const DIVIDING_LINE = '---';

type Options = {
  /** Address of the page with the content, because images can be relative to it */
  baseUrl: URL;
  /** Whether to mention images. Smileys are always mentioned, because they are part of the text */
  includeImages: boolean;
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

    if (isInvisible(element)) {
      return;
    }

    if (name === 'br') {
      breakLine();
    } else if (isSmiley(element)) {
      append(describeSmiley(element, options.labels));
    } else if (name === 'img') {
      if (options.includeImages) {
        appendBlock(describeImage(element, options));
        isAfterImage = true;
      }
    } else if (name === 'hr') {
      appendBlock(DIVIDING_LINE);
      breakLine();
    } else if (isMedia(element)) {
      const address = findMediaAddress(element, options.baseUrl) ?? '';
      appendBlock(describe(getMediaName(element, options.labels), address, options));
      breakLine();
    } else if (name === 'li') {
      visitListItem(element, isPreformatted);
    } else if (element.classList.contains('quote')) {
      visitQuote(element, isPreformatted);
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

  /** Starts every line of a quote with `> `, like in emails */
  function visitQuote(element: Element, isPreformatted: boolean): void {
    startBlock();
    const start = lines.length - 1;

    visitChildren(element, isPreformatted);

    for (const line of cleanLines(lines.splice(start))) {
      lines.push(`> ${line}`);
    }

    breakLine();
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

  return cleanLines(lines);
}

/** Removes spaces at the end of lines, empty lines at the beginning and end, and all but one empty line in a row */
function cleanLines(lines: string[]): string[] {
  const trimmedLines = lines.map<string>((line) => line.replaceAll('\u00A0', ' ').trimEnd());
  const end = trimmedLines.findLastIndex((line) => line !== '') + 1;

  return trimmedLines
    .slice(0, end)
    .filter((line, index) => line !== '' || (index > 0 && trimmedLines[index - 1] !== ''));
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

  return `[${name} ${labels.at} ${resolveAddress(source, baseUrl)}]`;
}
