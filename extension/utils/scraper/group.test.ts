import { describe, expect, it } from 'vitest';
import groupListPage from './fixtures/group-list.html?raw';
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
    .map(([label, value]) => `<tr><td class="label">${label}</td><td>${value}</td></tr>`)
    .join('');

  return parse(
    `<div id="tab-pane-1"><div class="tab-page"><table class="table"><tr><th>Infos</th></tr><tr><td><table class="profileTable"><tbody>${infos}</tbody></table></td></tr></table></div></div>`,
  );
}

describe('parseGroups', () => {
  it('reads all groups', () => {
    expect(parseGroups(parse(groupListPage), PAGE_URL)).toEqual([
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
    ]);
  });

  it('does not depend on the order or number of rows', () => {
    const page = createPage(FOUNDED_AT, TITLE, FOUNDER);

    expect(parseGroups(page, PAGE_URL)).toHaveLength(1);
  });

  it('returns nothing for a page without groups', () => {
    expect(parseGroups(parse('<h1>Login</h1>'), PAGE_URL)).toEqual([]);
  });

  it.each([
    ['title', [FOUNDER, FOUNDED_AT]],
    ['founder', [TITLE, FOUNDED_AT]],
    ['date', [TITLE, FOUNDER]],
  ])('rejects a group without %s', (_, rows) => {
    expect(() => parseGroups(createPage(...rows), PAGE_URL)).toThrow(
      'without title, founder or date',
    );
  });

  it('rejects a group without ID', () => {
    const title = ['Titel:', '<a href="/groups/group.html">Beispiel</a>'];

    expect(() => parseGroups(createPage(title, FOUNDER, FOUNDED_AT), PAGE_URL)).toThrow(
      'Cannot read the ID of a group from "/groups/group.html"',
    );
  });
});
