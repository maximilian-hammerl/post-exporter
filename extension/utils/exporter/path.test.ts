import { describe, expect, it } from 'vitest';
import type { Group } from '../scraper/group';
import type { Thread } from '../scraper/thread';
import { LABELS } from './label';
import { createPaths, type Selection } from './path';

function createItem(id: number, title: string): Group & Thread {
  const url = new URL(`https://forum.example/${id}`);

  return { id, title, url, author: 'Anna', postedAt: '2026-08-18T16:03' };
}

/** Creates the names of threads in one group. Their IDs are 1, 2, 3… */
function createNames(...titles: string[]): string[] {
  const threads = titles.map<Group & Thread>((title, index) => createItem(index + 1, title));

  return createPaths([{ group: createItem(1, 'A'), threads }], true, LABELS.de).map<string>(
    ({ path }) => path.replace('A Gruppe/', ''),
  );
}

describe('createPaths', () => {
  const selections = [
    { group: createItem(5, 'Kochen'), threads: [createItem(1, 'Suppe'), createItem(2, 'Kuchen')] },
    { group: createItem(6, 'Spiele'), threads: [createItem(3, 'Suppe')] },
  ];

  it('creates a folder for every group', () => {
    const paths = createPaths(selections, true, LABELS.de);

    expect(paths.map<string>(({ path }) => path)).toStrictEqual([
      'Kochen Gruppe/Suppe Thema',
      'Kochen Gruppe/Kuchen Thema',
      'Spiele Gruppe/Suppe Thema',
    ]);
    expect(paths.map<number[]>(({ group, thread }) => [group.id, thread.id])).toStrictEqual([
      [5, 1],
      [5, 2],
      [6, 3],
    ]);
  });

  it('can start file names with the group instead', () => {
    expect(createPaths(selections, false, LABELS.en).map<string>(({ path }) => path)).toStrictEqual(
      ['Kochen Group-Suppe Thread', 'Kochen Group-Kuchen Thread', 'Spiele Group-Suppe Thread'],
    );
  });

  it('adds the ID if file names of different groups are the same', () => {
    const similarSelections = [
      { group: createItem(5, 'A'), threads: [createItem(1, 'B Gruppe-C')] },
      { group: createItem(6, 'A Gruppe-B'), threads: [createItem(2, 'C')] },
    ];

    expect(
      createPaths(similarSelections, false, LABELS.de).map<string>(({ path }) => path),
    ).toStrictEqual(['A Gruppe-B Gruppe-C (1) Thema', 'A Gruppe-B Gruppe-C (2) Thema']);
  });

  it('adds the ID to groups with the same title', () => {
    const threads = [createItem(1, 'Suppe')];
    const groups = [createItem(5, 'Test'), createItem(6, 'Test')];

    expect(
      createPaths(
        groups.map<Selection>((group) => ({ group, threads })),
        true,
        LABELS.de,
      ).map<string>(({ path }) => path),
    ).toStrictEqual(['Test (5) Gruppe/Suppe Thema', 'Test (6) Gruppe/Suppe Thema']);
  });

  it.each([
    ['the same', ['Haus', 'Haus', 'Baum'], ['Haus (1)', 'Haus (2)', 'Baum']],
    ['the same in lower case', ['Haus', 'HAUS'], ['Haus (1)', 'HAUS (2)']],
    ['the same with different codes', ['für', 'fu\u0308r'], ['für (1)', 'fu\u0308r (2)']],
    ['the same without forbidden characters', ['Haus?', 'Haus'], ['Haus (1)', 'Haus (2)']],
    ['already like an ID', ['Haus', 'Haus', 'Haus (1)'], ['Haus (1)', 'Haus (2)', 'Haus (1) (3)']],
  ])('adds the ID if titles are %s', (_, titles, names) => {
    expect(createNames(...titles)).toStrictEqual(names.map<string>((name) => `${name} Thema`));
  });

  it('adds the ID if long titles only differ at the end', () => {
    const start = 'a'.repeat(60);

    expect(createNames(`${start}b`, `${start}c`)).toStrictEqual([
      `${start} (1) Thema`,
      `${start} (2) Thema`,
    ]);
  });

  it.each([
    ['Kapitel #2: Wer/Was?', 'Kapitel #2 Wer Was Thema'],
    ['Kapitel 1.5', 'Kapitel 1.5 Thema'],
    ['Grüße 😀 100%', 'Grüße 😀 100% Thema'],
    [String.raw`..\..\Haus`, 'Haus Thema'],
    ['.versteckt', 'versteckt Thema'],
    ['Haus\u202Elmth\u0000\n', 'Haus lmth Thema'],
    ['CON', 'CON Thema'],
    ['???', '(1) Thema'],
    ['', '(1) Thema'],
    ['😀'.repeat(70), `${'😀'.repeat(60)} Thema`],
  ])('creates from "%s" the name "%s"', (title, name) => {
    expect(createNames(title)).toStrictEqual([name]);
  });
});
