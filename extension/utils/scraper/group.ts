import type { AuthorAndDate } from './author-and-date';
import { parseDate } from './date';
import { normalizeSpaces } from './text';

/** The author is the founder of the group, and empty if the forum no longer shows one */
export type Group = AuthorAndDate & {
  id: number;
  title: string;
  url: string;
};

/**
 * Reads the groups of one page of "my groups", in the order of the page.
 *
 * @param pageUrl Address of the page, because its links are relative
 */
export function parseGroups(page: Document, pageUrl: string): Group[] {
  const rows = page.querySelectorAll('#tab-pane-1 > .tab-page > table.table > tbody > tr');
  // The first row contains the column titles
  const groups = [...rows].filter((row) => !row.querySelector(':scope > th'));

  return groups.map((row) => parseGroup(row, pageUrl));
}

function parseGroup(row: Element, pageUrl: string): Group {
  const link = findValue(row, 'Titel:')?.querySelector('a');
  const founder = findValue(row, 'Gründer:');
  const foundedAt = findValue(row, 'Gegründet am:');

  if (!link || !founder || !foundedAt) {
    throw new Error('Cannot read a group without title, founder or date');
  }

  const url = new URL(link.getAttribute('href') ?? '', pageUrl);

  return {
    id: parseId(url),
    title: link.textContent.trim(),
    url: url.href,
    author: normalizeSpaces(founder.textContent),
    postedAt: parseDate(foundedAt.textContent),
  };
}

/** Finds the cell next to a label, so that missing or additional rows do not matter */
function findValue(row: Element, label: string): Element | null | undefined {
  const labels = row.querySelectorAll('table.profileTable > tbody > tr > td.label');

  return [...labels].find((cell) => normalizeSpaces(cell.textContent) === label)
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
