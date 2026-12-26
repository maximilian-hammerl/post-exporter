import { type AuthorAndDate, parseAuthorAndDate } from './author-and-date';

export type Thread = AuthorAndDate & {
  id: number;
  title: string;
  url: string;
};

/**
 * Reads the threads of one page of a thread list, in the order of the page.
 *
 * @param pageUrl Address of the page, because its links are relative
 */
export function parseThreads(page: Document, pageUrl: string): Thread[] {
  const rows = [...page.querySelectorAll('table.tableForums > tbody > tr')];

  if (rows.length === 1 && isEmptyMessage(rows[0]!)) {
    return [];
  }

  return rows.map((row) => parseThread(row, pageUrl));
}

/** Without threads, the only row says "Dieses Forum ist noch leer." */
function isEmptyMessage(row: Element): boolean {
  return row.querySelector(':scope > td *') === null;
}

function parseThread(row: Element, pageUrl: string): Thread {
  // Sticky and unread threads have different classes, but the same structure
  const link = row.querySelector(':scope > td:first-child > h2 > a');
  const info = row.querySelector(':scope > td:first-child > span.small');

  if (!link || !info) {
    throw new Error('Cannot read a thread without title or author');
  }

  const path = link.getAttribute('href') ?? '';

  return {
    id: parseId(path),
    title: link.textContent.trim(),
    url: new URL(path, pageUrl).href,
    ...parseAuthorAndDate(info.textContent),
  };
}

/** Links look like `das_alte_haus-1001-t.html` */
function parseId(path: string): number {
  const id = /-(\d+)-t\.html$/.exec(path)?.[1];

  if (!id) {
    throw new Error(`Cannot read the ID of a thread from "${path}"`);
  }

  return Number(id);
}
