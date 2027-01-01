import { describe, expect, it } from 'vitest';
import threadPage from '../scraper/fixtures/thread.html?raw';
import type { Warning } from '../scraper/page';
import { parsePosts } from '../scraper/post';
import { LABELS } from './label';
import type { ContentOptions } from './option';
import { createTxt } from './txt';

const GROUP = {
  id: 5,
  title: 'Beispiel',
  url: new URL('https://forum.example/groups/group.html?id=5'),
  author: 'Anna Beispiel',
  postedAt: '2026-08-01',
};

const THREAD = {
  id: 1001,
  title: 'Das alte Haus',
  url: new URL('https://forum.example/forum/das_alte_haus-1001-t.html'),
  author: 'Anna Beispiel',
  postedAt: '2026-08-18T16:03',
};

const EVERYTHING: ContentOptions = {
  includeGroupAndThreadTitles: true,
  includeUsernames: true,
  includeDates: true,
  includeGroupAndThreadLinks: true,
  includeNumbersAbovePosts: true,
  imageHandling: 'downloadFromForum',
  showNewestPostsFirst: false,
};

const NOTHING: ContentOptions = {
  includeGroupAndThreadTitles: false,
  includeUsernames: false,
  includeDates: false,
  includeGroupAndThreadLinks: false,
  includeNumbersAbovePosts: false,
  imageHandling: 'leaveOut',
  showNewestPostsFirst: false,
};

function create(options: ContentOptions, warnings: Warning[] = []): string[] {
  const page = new DOMParser().parseFromString(threadPage, 'text/html');
  const { items } = parsePosts(page, THREAD.url);

  return createTxt(GROUP, THREAD, { items, warnings }, options, LABELS.de).split('\r\n');
}

describe('createTxt', () => {
  it('contains everything', () => {
    expect(create(EVERYTHING)).toStrictEqual([
      'Beispiel',
      'Von Anna Beispiel am 01.08.2026',
      'URL: https://forum.example/groups/group.html?id=5',
      '',
      'Das alte Haus',
      'Von Anna Beispiel am 18.08.2026 16:03',
      'URL: https://forum.example/forum/das_alte_haus-1001-t.html',
      '',
      '(1/4) von Anna Beispiel am 18.08.2026 16:03',
      'Es war einmal ein altes Haus.',
      'Darin wohnte niemand.',
      '',
      '',
      '(2/4) von Ben am Meer am 19.08.2026 09:15',
      '[Haus.jpg unter http://static2.yooco.de/n/1/1/u/1/102/storage/Haus.jpg]',
      '',
      '',
      '(3/4) von Anna Beispiel am 20.08.2026 20:30',
      '> Darin wohnte niemand.',
      'Doch, ein Gespenst!',
      '[Bild unter https://forum.example/images/gespenst.png]',
      'Und was nun?',
      '',
      '',
      '(4/4) von Ben am Meer am 21.08.2026 07:00',
      '',
      '',
      expect.stringMatching(/^Exportiert mit Post Exporter [\d.]+ am \d\d\.\d\d\.\d{4}$/),
      '',
    ]);
  });

  it('contains only the text of the posts', () => {
    expect(create(NOTHING).filter((line) => line !== '')).toStrictEqual([
      'Es war einmal ein altes Haus.',
      'Darin wohnte niemand.',
      '> Darin wohnte niemand.',
      'Doch, ein Gespenst!',
      'Und was nun?',
      expect.stringContaining('Post Exporter'),
    ]);
  });

  it('can leave out author, date and address of group and thread', () => {
    expect(create({ ...NOTHING, includeGroupAndThreadTitles: true }).slice(0, 5)).toStrictEqual([
      'Beispiel',
      '',
      'Das alte Haus',
      '',
      'Es war einmal ein altes Haus.',
    ]);
  });

  it.each([
    [1, 'Hinweis: 1 Beitrag konnte nicht gelesen werden'],
    [2, 'Hinweis: 2 Beiträge konnten nicht gelesen werden'],
  ])('starts with a note if %i posts are missing', (count, note) => {
    const warnings = Array.from<unknown, Warning>({ length: count }, () => ({
      reason: 'Test',
      excerpt: 'Test',
      pageUrl: THREAD.url,
    }));

    expect(create(EVERYTHING, warnings).slice(0, 3)).toStrictEqual([note, '', 'Beispiel']);
  });

  it('supports extremely long threads', () => {
    const content = document.createElement<'div'>('div');
    content.innerHTML = `<pre>${'Zeile\n'.repeat(200_000)}</pre>`;
    const post = { id: 1, author: 'Anna', postedAt: '2026-08-18T16:03', content };
    const txt = createTxt(GROUP, THREAD, { items: [post], warnings: [] }, NOTHING, LABELS.de);

    expect(txt.split('Zeile')).toHaveLength(200_001);
  });
});
