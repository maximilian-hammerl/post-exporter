import { describe, expect, it } from 'vitest';
import groupListPage from './fixtures/group-list.html?raw';
import { UnexpectedPageError } from './error';
import { parseGroups } from './group';

const PAGE_URL = new URL('https://forum.example/groups/mygroups.html');

const TITLE = ['Titel:', '<a href="/groups/group.html?id=5"><strong>Beispiel</strong></a>'];
const FOUNDER = ['Gründer:', '<a href="/profile/Anna.html">Anna</a>'];
const FOUNDED_AT = ['Gegründet am:', '01.08.2026'];

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

function createPage(...rows: string[][]): Document {
  const infos = rows
    .map<string>(([label, value]) => `<tr><td class="label">${label}</td><td>${value}</td></tr>`)
    .join('');

  return parse(
    `<div id="tab-pane-1"><div class="tab-page"><table class="table"><tr><th>Infos</th></tr><tr><td><table class="profileTable"><tbody>${infos}</tbody></table></td></tr></table></div></div>`,
  );
}

describe('parseGroups', () => {
  it('reads all groups', () => {
    expect(parseGroups(parse(groupListPage), PAGE_URL)).toStrictEqual({
      warnings: [],
      items: [
        {
          id: 5,
          title: 'Beispiel',
          url: new URL('https://forum.example/groups/group.html?id=5'),
          author: 'Anna Beispiel',
          postedAt: '2026-08-01',
        },
        {
          id: 17,
          title: 'Licht & Schatten',
          url: new URL('https://forum.example/groups/group.html?id=17'),
          author: '',
          postedAt: '2024-02-29',
        },
      ],
    });
  });

  it('reads groups of English forums', () => {
    const page = createPage(
      ['Title:', TITLE[1]!],
      ['Founder:', FOUNDER[1]!],
      ['Created:', '08/01/2026'],
    );

    expect(parseGroups(page, PAGE_URL).items).toMatchObject([
      { title: 'Beispiel', author: 'Anna', postedAt: '2026-08-01' },
    ]);
  });

  it('does not depend on the order or number of rows', () => {
    const page = createPage(FOUNDED_AT, TITLE, FOUNDER);

    expect(parseGroups(page, PAGE_URL).items).toHaveLength(1);
  });

  it('returns nothing for a user without groups', () => {
    const page = parse(
      '<div id="tab-pane-1"><div class="tab-page"><p>Keine Gruppen</p></div></div>',
    );

    expect(parseGroups(page, PAGE_URL)).toStrictEqual({ items: [], warnings: [] });
  });

  it('rejects a page without group list', () => {
    expect(() => parseGroups(parse('<h1>Titel</h1>'), PAGE_URL)).toThrow(UnexpectedPageError);
  });

  it.each([
    ['title', [FOUNDER, FOUNDED_AT]],
    ['founder', [TITLE, FOUNDED_AT]],
    ['date', [TITLE, FOUNDER]],
  ])('skips a group without %s and warns', (_, rows) => {
    const { items, warnings } = parseGroups(createPage(...rows), PAGE_URL);

    expect(items).toStrictEqual([]);
    expect(warnings).toStrictEqual([
      {
        reason: 'Cannot read a group without title, founder or date',
        excerpt: expect.stringMatching(/Beispiel|Anna/),
        pageUrl: PAGE_URL,
      },
    ]);
  });

  it('skips a group without ID and warns', () => {
    const title = ['Titel:', '<a href="/groups/group.html">Beispiel</a>'];

    const page = createPage(title, FOUNDER, FOUNDED_AT);
    const {
      items,
      warnings: [warning],
    } = parseGroups(page, PAGE_URL);

    expect(items).toStrictEqual([]);
    expect(warning?.reason).toBe('Cannot read the ID of a group from "/groups/group.html"');
  });
});
