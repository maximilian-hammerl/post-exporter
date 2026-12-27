import { type AuthorAndDate, parseAuthorAndDate } from './author-and-date';
import { UnexpectedPageError } from './error';
import type { Group } from './group';
import {
  type LoadPage,
  loadItems,
  type Navigation,
  openPage,
  type Page,
  parseElements,
  type Result,
} from './page';

export type Thread = AuthorAndDate & {
  id: number;
  title: string;
  url: URL;
};

const NAVIGATION: Navigation = {
  links: '#content > form > p > span > a',
  path: '/forum/show_forum.html',
};

/** Loads all threads of a group */
export async function loadThreads(group: Group, loadPage: LoadPage): Promise<Result<Thread>> {
  const listUrl = findListUrl(await openPage(group.url, loadPage));

  return loadItems<Thread>(listUrl, loadPage, parseThreads, NAVIGATION);
}

/** The thread list has an ID of its own, which only the page of the group contains */
function findListUrl(groupPage: Page): URL {
  const path = groupPage.document.querySelector<Element>('a.icon.topics')?.getAttribute('href');

  if (!path) {
    throw new UnexpectedPageError(groupPage.url, 'the link to the threads');
  }

  return new URL(path, groupPage.url);
}

/**
 * Reads the threads of one page of a thread list, in the order of the page.
 *
 * @param pageUrl Address of the page, because its links are relative
 */
export function parseThreads(page: Document, pageUrl: URL): Result<Thread> {
  const table = page.querySelector<Element>('table.tableForums');

  if (!table) {
    throw new UnexpectedPageError(pageUrl, 'the list of threads');
  }

  const rows = [...table.querySelectorAll<Element>(':scope > tbody > tr')];

  if (rows.length === 1 && isEmptyMessage(rows[0]!)) {
    return { items: [], warnings: [] };
  }

  return parseElements<Thread>(rows, pageUrl, (row) => parseThread(row, pageUrl));
}

/** Without threads, the only row says "Dieses Forum ist noch leer." */
function isEmptyMessage(row: Element): boolean {
  return row.querySelector<Element>(':scope > td *') === null;
}

function parseThread(row: Element, pageUrl: URL): Thread {
  // Sticky and unread threads have different classes, but the same structure
  const link = row.querySelector<Element>(':scope > td:first-child > h2 > a');
  const info = row.querySelector<Element>(':scope > td:first-child > span.small');

  if (!link || !info) {
    throw new Error('Cannot read a thread without title or author');
  }

  const path = link.getAttribute('href') ?? '';

  return {
    id: parseId(path),
    title: link.textContent.trim(),
    url: new URL(path, pageUrl),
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
