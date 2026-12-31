import { logProblem } from '../problem-report';
import type { Group } from '../scraper/group';
import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import { normalizeSpaces } from '../scraper/text';
import type { Thread } from '../scraper/thread';
import { describeSmiley, isSmiley } from './element';
import styles from './docx.css?raw';
import { PROGRAM } from './footer';
import { createHtml } from './html';
import type { Labels } from './label';
import type { ContentOptions } from './option';

/** Marks the addresses of images that are in the Word file */
const PREFIX = 'image:';

/** Word has its own styles for these. Its navigation then lists all posts. Headings in posts must not look like posts */
const WORD_STYLES = { 'body > h2': 'Title', '.post > h4': 'Heading1', '.content h1': 'Heading2' };

/** How files start that Word can show: PNG, JPEG, GIF and BMP. The server can be wrong about the type */
const WORD_IMAGE = /^(‰PNG|ÿØÿ|GIF8|BM)/;

/** Word does not support wider tables, and may not open files that contain them */
const MAX_COLUMNS = 63;

/**
 * Creates a Word file, with the same content as an HTML file.
 *
 * @param posts Oldest first, with a warning for every post that could not be read
 * @param downloadedImages All downloaded images by their address. Others become links, because Word does not load them
 */
export async function createDocx(
  group: Group,
  thread: Thread,
  posts: Result<Post>,
  options: ContentOptions,
  labels: Labels,
  downloadedImages: ReadonlyMap<string, Blob>,
): Promise<Blob> {
  // Are large, and most exports do not need them
  const [{ Document, Packer }, { htmlToContent }] = await Promise.all<
    [Promise<typeof import('docx')>, Promise<typeof import('docx/html')>]
  >([import('docx'), import('docx/html')]);
  // Old posts use other addresses for the same image, for example with http
  const addresses = new Map<string, string>(
    [...downloadedImages.keys()].map<[string, string]>((address) => [address, address]),
  );
  const html = createHtml(group, thread, posts, options, labels, addresses);
  // Is never shown, so it does not load images
  const page = new DOMParser().parseFromString(html, 'text/html');
  const wordImages = new Map<string, ArrayBuffer | undefined>();

  for (const image of page.querySelectorAll<HTMLImageElement>('img')) {
    const source = image.getAttribute('src') ?? '';

    if (!wordImages.has(source)) {
      wordImages.set(source, await convertForWord(source, downloadedImages));
    }

    if (wordImages.get(source)) {
      // Otherwise, `docx` reads images in the address itself, and leaves out what Word cannot show
      image.setAttribute('src', `${PREFIX}${source}`);
    } else {
      image.replaceWith(...describeImage(image, source, labels));
    }
  }

  for (const table of page.querySelectorAll<HTMLTableElement>('table')) {
    if (isTooWide(table)) {
      table.replaceWith(...splitTable(table));
    }
  }

  // Without headings and frames, nothing would show where a post ends
  for (const post of page.querySelectorAll<Element>('.post + .post:not(:has(> h4))')) {
    post.before(page.createElement<'hr'>('hr'));
  }

  const content = htmlToContent(page.documentElement.outerHTML, {
    images: (source) => wordImages.get(source.slice(PREFIX.length)),
    styleMap: WORD_STYLES,
    stylesheet: styles,
  });

  return Packer.toBlob(
    new Document({
      title: page.title,
      creator: PROGRAM,
      lastModifiedBy: PROGRAM,
      styles: {
        default: {
          // In half points
          document: { run: { font: 'Calibri', size: 22 } },
          // Without it, a heading can be the last line of a page, and Word may not list it
          heading1: { paragraph: { keepNext: true, outlineLevel: 0 } },
        },
      },
      sections: [{ children: content }],
    }),
  );
}

/**
 * Word cannot show for example WebP, so this creates a PNG. Returns nothing if the image is broken or was not downloaded.
 *
 * @param source Address of the image, which can also contain the whole image
 */
async function convertForWord(
  source: string,
  downloadedImages: ReadonlyMap<string, Blob>,
): Promise<ArrayBuffer | undefined> {
  try {
    const image = source.startsWith('data:')
      ? await (await fetch(source)).blob()
      : downloadedImages.get(source);

    if (!image) {
      return undefined;
    }

    const content = await image.arrayBuffer();
    const start = new TextDecoder('latin1').decode(content.slice(0, 4));

    if (WORD_IMAGE.test(start) || image.type === 'image/svg+xml') {
      return content;
    }

    const bitmap = await createImageBitmap(image);
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0);

    return await (await canvas.convertToBlob()).arrayBuffer();
  } catch (error) {
    // The address can also contain the whole image
    logProblem(error, source.startsWith('data:') ? undefined : new URL(source));

    return undefined;
  }
}

function isTooWide(table: HTMLTableElement): boolean {
  return [...table.rows].some(
    ({ cells }) =>
      [...cells].reduce<number>((count, cell) => count + cell.colSpan, 0) > MAX_COLUMNS,
  );
}

/** Puts the content of each cell on its own line, like in TXT files */
function splitTable(table: HTMLTableElement): Element[] {
  const cells = [...table.rows].flatMap<HTMLTableCellElement>((row) => [...row.cells]);

  return [...(table.caption ? [table.caption] : []), ...cells].map<HTMLDivElement>((cell) => {
    const line = table.ownerDocument.createElement<'div'>('div');
    line.append(...cell.childNodes);

    return line;
  });
}

/** Creates for example `[Topf unter https://…]` with a link */
function describeImage(image: Element, address: string, labels: Labels): (Node | string)[] {
  if (isSmiley(image)) {
    return [describeSmiley(image, labels)];
  }

  const name = normalizeSpaces(image.getAttribute('alt') ?? '') || labels.image;

  // The address can also contain the whole image, which would be thousands of characters
  if (!address || address.startsWith('data:')) {
    return [`[${name}]`];
  }

  const link = image.ownerDocument.createElement<'a'>('a');
  link.setAttribute('href', address);
  link.textContent = address;

  return [`[${name} ${labels.at} `, link, ']'];
}
