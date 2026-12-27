import type { AuthorAndDate } from './author-and-date';
import { parseDate } from './date';
import { UnexpectedPageError } from './error';
import { type LoadPage, loadItems, type Navigation, parseElements, type Result } from './page';
import { normalizeSpaces } from './text';

/** The author is the founder of the group */
export type Group = AuthorAndDate & {
  id: number;
  title: string;
  url: URL;
};

export const GROUPS_PATH = '/groups/mygroups.html';

const NAVIGATION: Navigation = {
  links: '#tab-pane-1 > .tab-page > .pagesBar > span > a',
  path: GROUPS_PATH,
};

/**
 * Loads all groups of the user.
 *
 * @param forumUrl Any address of the forum, because only its domain is used
 */
export function loadGroups(forumUrl: URL, loadPage: LoadPage): Promise<Result<Group>> {
  return loadItems<Group>(new URL(GROUPS_PATH, forumUrl), loadPage, parseGroups, NAVIGATION);
}

/**
 * Reads the groups of one page of "my groups", in the order of the page.
 *
 * @param pageUrl Address of the page, because its links are relative
 */
export function parseGroups(page: Document, pageUrl: URL): Result<Group> {
  const container = page.querySelector<Element>('#tab-pane-1 > .tab-page');

  if (!container) {
    throw new UnexpectedPageError(pageUrl, 'the list of groups');
  }

  const rows = container.querySelectorAll<Element>(':scope > table.table > tbody > tr');
  // The first row contains the column titles
  const groups = [...rows].filter((row) => !row.querySelector<Element>(':scope > th'));

  return parseElements<Group>(groups, pageUrl, (row) => parseGroup(row, pageUrl));
}

function parseGroup(row: Element, pageUrl: URL): Group {
  const link = findValue(row, 'Titel:', 'Title:')?.querySelector<HTMLAnchorElement>('a');
  const founder = findValue(row, 'Gründer:', 'Founder:');
  const foundedAt = findValue(row, 'Gegründet am:', 'Created:');

  if (!link || !founder || !foundedAt) {
    throw new Error('Cannot read a group without title, founder or date');
  }

  const url = new URL(link.getAttribute('href') ?? '', pageUrl);

  return {
    id: parseId(url),
    title: link.textContent.trim(),
    url,
    author: normalizeSpaces(founder.textContent),
    postedAt: parseDate(foundedAt.textContent),
  };
}

/** Finds the cell next to a German or English label, so that missing or additional rows do not matter */
function findValue(row: Element, ...labels: string[]): Element | null | undefined {
  const cells = row.querySelectorAll<Element>('table.profileTable > tbody > tr > td.label');

  return [...cells].find((cell) => labels.includes(normalizeSpaces(cell.textContent)))
    ?.nextElementSibling;
}

/** Links look like `/groups/group.html?id=5` */
function parseId(url: URL): number {
  const id = url.searchParams.get('id') ?? '';

  if (!/^\d+$/.test(id)) {
    throw new Error(`Cannot read the ID of a group from "${url.pathname}${url.search}"`);
  }

  return Number(id);
}
