import { normalizeSpaces } from '../scraper/text';
import type { Labels } from './label';

/** Elements that start on a new line. All others are part of the surrounding line, for example bold text */
const BLOCKS = new Set(
  (
    'address article aside blockquote center dd details div dl dt fieldset figcaption figure footer form ' +
    'h1 h2 h3 h4 h5 h6 header hr li main nav ol p pre section summary table tbody td tfoot th thead tr ul'
  ).split(' '),
);

const IGNORED = new Set(['script', 'style', 'template']);

type Options = {
  /** Address of the page with the content, because images can be relative to it */
  baseUrl: URL;
  /** Whether to mention images */
  images: boolean;
  labels: Labels;
};

/** Converts HTML to lines of text without formatting. Keeps empty lines, but never more than one in a row */
export function convertToLines(content: Element, options: Options): string[] {
  const lines = [''];
  // An image gets a line of its own, but a line break after it must not create an empty line
  let isAfterImage = false;

  function breakLine(): void {
    lines.push('');
    isAfterImage = false;
  }

  /** Unlike a line break, blocks do not create empty lines */
  function startBlock(): void {
    if (lines.at(-1) !== '') {
      breakLine();
    }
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
    } else if (name === 'img') {
      if (options.images) {
        startBlock();
        lines[lines.length - 1] = describeImage(element, options);
        isAfterImage = true;
      }
    } else {
      const isBlock = BLOCKS.has(name);

      if (isBlock) {
        startBlock();
      }

      for (const child of element.childNodes) {
        visit(child, isPreformatted || name === 'pre');
      }

      if (isBlock) {
        startBlock();
      }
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

/** Creates for example `[Haus.jpg unter https://…]` or `[Bild unter https://…]` */
function describeImage(image: Element, { baseUrl, labels }: Options): string {
  const name = normalizeSpaces(image.getAttribute('alt') ?? '') || labels.image;
  const source = image.getAttribute('src')?.trim() ?? '';

  // The address can also contain the whole image, which would be thousands of characters
  if (source === '' || source.startsWith('data:')) {
    return `[${name}]`;
  }

  const url = URL.canParse(source, baseUrl) ? new URL(source, baseUrl).href : source;

  return `[${name} ${labels.at} ${url}]`;
}
