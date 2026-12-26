import { describe, expect, it } from 'vitest';
import { ForumTabError } from './connection/error';
import { ForumError, NotLoggedInError } from './scraper/error';
import {
  concernsAllGroups,
  createSelections,
  findUnreadable,
  type GroupEntry,
  searchThreads,
} from './thread-list';

function createEntry(id: number, title: string, threadTitles: string[]): GroupEntry {
  const info = { author: 'Anna', postedAt: '2026-08-18T16:03' };

  return {
    group: { id, title, url: new URL(`https://forum.test/groups/group.html?id=${id}`), ...info },
    threads: threadTitles.map((threadTitle, index) => ({
      id: id * 100 + index,
      title: threadTitle,
      url: new URL(`https://forum.test/forum/x-${id * 100 + index}-t.html`),
      ...info,
    })),
    warnings: [],
    isLoading: false,
  };
}

const ENTRIES = [
  createEntry(1, 'Kochen', ['Suppe', 'Käsekuchen']),
  createEntry(2, 'Spiele', ['Schach', 'Kuchen backen']),
  createEntry(3, 'Leer', []),
];

function getTitles(entries: GroupEntry[]) {
  return entries.map(({ group, threads }) => [group.title, threads.map(({ title }) => title)]);
}

describe('searchThreads', () => {
  it('finds threads in all groups, regardless of upper and lower case', () => {
    expect(getTitles(searchThreads(ENTRIES, ' KUCHEN '))).toEqual([
      ['Kochen', ['Käsekuchen']],
      ['Spiele', ['Kuchen backen']],
    ]);
  });

  it('finds all threads of a group by its title', () => {
    expect(getTitles(searchThreads(ENTRIES, 'koch'))).toEqual([
      ['Kochen', ['Suppe', 'Käsekuchen']],
    ]);
  });

  it('finds umlauts that consist of two characters', () => {
    expect(getTitles(searchThreads(ENTRIES, 'ka\u0308se'))).toEqual([['Kochen', ['Käsekuchen']]]);
  });

  it('shows everything without a query', () => {
    expect(searchThreads(ENTRIES, '  ')).toEqual(ENTRIES);
  });

  it('does not change the groups', () => {
    searchThreads(ENTRIES, 'suppe');

    expect(ENTRIES[0]!.threads).toHaveLength(2);
  });
});

describe('createSelections', () => {
  it('only contains selected threads and their groups', () => {
    const selections = createSelections(ENTRIES, new Set([101, 200]));

    expect(selections.map(({ group, threads }) => [group.id, threads.map(({ id }) => id)])).toEqual(
      [
        [1, [101]],
        [2, [200]],
      ],
    );
  });
});

describe('concernsAllGroups', () => {
  const url = new URL('https://forum.test/');

  it.each([
    [new ForumTabError(), true],
    [new NotLoggedInError(url), true],
    [new ForumError(url, 'Diese Gruppe ist gesperrt.'), false],
  ])('%s: %s', (error, expected) => {
    expect(concernsAllGroups(error)).toBe(expected);
  });
});

describe('findUnreadable', () => {
  const pageUrl = new URL('https://forum.test/forum/show_forum.html');
  const warning = { reason: 'Ohne Autor', excerpt: 'Pudding', pageUrl };
  const [cooking, games] = ENTRIES as [GroupEntry, GroupEntry, GroupEntry];
  const locked = { ...createEntry(4, 'Gesperrt', []), error: new Error('Keine Rechte') };
  const entries = [{ ...cooking, warnings: [warning] }, games, locked];
  const groupWarning = { reason: 'Ohne Titel', excerpt: 'Alte Gruppe', pageUrl };

  it('finds everything if everything else is selected', () => {
    const selectedIds = new Set([100, 101, 200, 201]);

    expect(findUnreadable(entries, [groupWarning], selectedIds)).toEqual([
      { excerpt: 'Alte Gruppe', url: pageUrl, reason: 'Ohne Titel' },
      { group: cooking.group, excerpt: 'Pudding', url: pageUrl, reason: 'Ohne Autor' },
      { group: locked.group, url: locked.group.url, reason: 'Keine Rechte' },
    ]);
  });

  it('only finds threads of a group if just that group is selected', () => {
    expect(findUnreadable(entries, [groupWarning], new Set([100, 101]))).toEqual([
      { group: cooking.group, excerpt: 'Pudding', url: pageUrl, reason: 'Ohne Autor' },
    ]);
  });

  it('finds nothing if someone selects single threads', () => {
    expect(findUnreadable(entries, [groupWarning], new Set([100, 200]))).toEqual([]);
  });
});
