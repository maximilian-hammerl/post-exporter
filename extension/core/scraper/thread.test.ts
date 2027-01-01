import { describe, expect, it } from 'vitest';
import threadListPage from './fixtures/thread-list.html?raw';
import { UnexpectedPageError } from './error';
import { parseThreads } from './thread';

const PAGE_URL = new URL('https://forum.example/forum/gruppe_beispiel-10-f.html');

const READABLE =
  '<tr><td><h2 class="thread"><a href="b-2-t.html">B</a></h2><span class="small">von Ben am 19.08.2026 09:15</span></td></tr>';

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

function createList(row: string): string {
  return `<table class="sortable tableForums"><thead><tr><th>Beitrag</th></tr></thead><tbody>${row}</tbody></table>`;
}

describe('parseThreads', () => {
  it('reads normal, unread and sticky threads', () => {
    expect(parseThreads(parse(threadListPage), PAGE_URL)).toStrictEqual({
      warnings: [],
      items: [
        {
          id: 900,
          title: 'Regeln',
          url: new URL('https://forum.example/forum/regeln-900-t.html'),
          author: 'Anna Beispiel',
          postedAt: '2026-08-01T12:00',
        },
        {
          id: 910,
          title: 'Steckbriefe',
          url: new URL('https://forum.example/forum/steckbriefe-910-t.html'),
          author: 'Ben am Meer',
          postedAt: '2026-08-02T08:30',
        },
        {
          id: 1001,
          title: 'Das alte Haus',
          url: new URL('https://forum.example/forum/das_alte_haus-1001-t.html'),
          author: 'Anna Beispiel',
          postedAt: '2026-08-18T16:03',
        },
        {
          id: 980,
          title: 'Kapitel 2: Licht & Schatten',
          url: new URL('https://forum.example/forum/kapitel_2_licht_schatten-980-t.html'),
          author: 'Gelöschtes Mitglied',
          postedAt: '2026-08-10T19:45',
        },
      ],
    });
  });

  it('returns nothing for a group without threads', () => {
    const row = '<tr><td>Dieses Forum ist noch leer.</td><td>-</td><td>-</td></tr>';

    expect(parseThreads(parse(createList(row)), PAGE_URL)).toStrictEqual({
      items: [],
      warnings: [],
    });
  });

  it('rejects a page without thread list', () => {
    expect(() => parseThreads(parse('<h1>Titel</h1>'), PAGE_URL)).toThrow(UnexpectedPageError);
  });

  it.each([
    ['title', '<span class="small">von Anna am 18.08.2026 16:03</span>'],
    ['author', '<h2 class="thread"><a href="titel-1-t.html">Titel</a></h2>'],
  ])('skips a thread without %s and warns', (_, cell) => {
    const page = parse(createList(`<tr><td>${cell}</td></tr>${READABLE}`));
    const { items, warnings } = parseThreads(page, PAGE_URL);

    expect(items.map<number>(({ id }) => id)).toStrictEqual([2]);
    expect(warnings).toStrictEqual([
      {
        reason: 'Cannot read a thread without title or author',
        excerpt: expect.stringMatching(/Titel|Anna/),
        pageUrl: PAGE_URL,
      },
    ]);
  });

  it('skips a thread without ID and warns', () => {
    const cell =
      '<h2 class="thread"><a href="titel.html">Titel</a></h2><span class="small">von Anna am 18.08.2026 16:03</span>';
    const page = parse(createList(`<tr><td>${cell}</td></tr>`));

    const {
      items,
      warnings: [warning],
    } = parseThreads(page, PAGE_URL);

    expect(items).toStrictEqual([]);
    expect(warning?.reason).toContain('Cannot read the ID');
  });
});
