import { describe, expect, it } from 'vitest';
import { ForumError, NotLoggedInError, UnexpectedPageError } from './error';
import { loadItems, type LoadPage, openPage, type Page, parseElements, type Result } from './page';
import { loadGroups } from './group';
import { loadPosts } from './post';
import { loadThreads } from './thread';

const FORUM_URL = new URL('https://forum.example');

/** Loads the given pages instead of real ones. Other addresses cause an error */
function createLoadPage(pages: Record<string, string>): LoadPage {
  return async (url) => {
    const html = pages[url.pathname + url.search];

    if (html === undefined) {
      throw new Error(`Unexpected address "${url}"`);
    }

    return { document: new DOMParser().parseFromString(html, 'text/html'), url };
  };
}

function getIds({ items }: Result<{ id: number }>): number[] {
  return items.map<number>(({ id }) => id);
}

const HEADER_LOGIN = '<form id="head_center_login" action="/login.do"></form>';
const LOGIN_PAGE = `${HEADER_LOGIN}<div id="content"><h1>Login</h1><div><form action="/login.do"></form></div></div>`;

describe('openPage', () => {
  const url = new URL('/page.html', FORUM_URL);

  function open(html: string): Promise<Page> {
    return openPage(url, createLoadPage({ '/page.html': html }));
  }

  it('returns public pages, although their header contains a login form', async () => {
    const page = await open(`${HEADER_LOGIN}<div id="content"><h1>Forum</h1></div>`);

    expect(page.url).toStrictEqual(url);
  });

  it('recognises that the user is not logged in', async () => {
    await expect(open(LOGIN_PAGE)).rejects.toThrow(NotLoggedInError);
  });

  it.each(['Fehler', 'Error'])('passes on errors of the forum: %s', async (heading) => {
    const html = `<div id="content"><h1>${heading}</h1><p>Hoppla</p><p><pre>Der angegebene Thread konnte nicht gefunden werden.</pre></p></div>`;

    await expect(open(html)).rejects.toThrow(
      new ForumError(url, 'Der angegebene Thread konnte nicht gefunden werden.'),
    );
  });

  it('does not confuse a thread called "Fehler" with an error', async () => {
    const html =
      '<div id="content"><h1>Fehler</h1><div class="forum_postbody"><pre>Code</pre></div></div>';

    await expect(open(html)).resolves.toBeDefined();
  });
});

describe('loadItems', () => {
  function load(pages: Record<string, string>): Promise<Result<{ id: number }>> {
    const parse = (page: Document, pageUrl: URL): Result<{ id: number }> =>
      parseElements<{ id: number }>(
        page.querySelectorAll<HTMLLIElement>('li'),
        pageUrl,
        ({ textContent }) => {
          if (!/^\d+$/.test(textContent)) {
            throw new Error('Not a number');
          }

          return { id: Number(textContent) };
        },
      );

    return loadItems<{ id: number }>(
      new URL('/list.html', FORUM_URL),
      createLoadPage(pages),
      parse,
      {
        links: 'nav > a',
        path: '/list.html',
      },
    );
  }

  it('loads a single page', async () => {
    const items = await load({ '/list.html': '<li>1</li><li>2</li>' });

    expect(getIds(items)).toStrictEqual([1, 2]);
  });

  it('follows the links to all pages', async () => {
    const items = await load({
      '/list.html':
        '<li>1</li><nav><a href="list.html?p=2">2</a><a href="list.html?p=2">»</a></nav>',
      '/list.html?p=2':
        '<li>2</li><nav><a href="list.html?p=1">«</a><a href="/list.html?p=3">»</a></nav>',
      '/list.html?p=3':
        '<li>3</li><nav><a href="list.html?p=2">«</a><a href="list.html?p=1">1</a></nav>',
    });

    expect(getIds(items)).toStrictEqual([1, 2, 3]);
  });

  it('ignores "»" outside the navigation', async () => {
    const items = await load({ '/list.html': '<li>1</li><p><a href="other.html">»</a></p>' });

    expect(getIds(items)).toStrictEqual([1]);
  });

  it('finds an item that moves to the first page while loading, and returns no item twice', async () => {
    const link = '<nav><a href="list.html?p=2">»</a></nav>';
    const firstPages = [`<li>1</li><li>2</li>${link}`, `<li>4</li><li>1</li>${link}`];
    const items = await load({
      get '/list.html'() {
        return firstPages.shift()!;
      },
      '/list.html?p=2': '<li>2</li><li>3</li>',
    });

    expect(getIds(items)).toStrictEqual([1, 2, 3, 4]);
  });

  it('collects the warnings of all pages', async () => {
    const { items, warnings } = await load({
      '/list.html': '<li>1</li><li> Eins\n  zu viel </li><nav><a href="list.html?p=2">»</a></nav>',
      '/list.html?p=2': `<li>${'x'.repeat(500)}</li><li>2</li>`,
    });

    expect(items).toStrictEqual([{ id: 1 }, { id: 2 }]);
    expect(warnings).toStrictEqual([
      {
        reason: 'Not a number',
        excerpt: 'Eins zu viel',
        pageUrl: new URL('/list.html', FORUM_URL),
      },
      {
        reason: 'Not a number',
        excerpt: 'x'.repeat(100),
        pageUrl: new URL('/list.html?p=2', FORUM_URL),
      },
    ]);
  });

  it('stops with an error if the login expires while loading', async () => {
    const pages = {
      '/list.html': '<li>1</li><nav><a href="list.html?p=2">»</a></nav>',
      '/list.html?p=2': LOGIN_PAGE,
    };

    await expect(load(pages)).rejects.toThrow(NotLoggedInError);
  });

  it('stops at an empty page, although it links to another one', async () => {
    const items = await load({
      '/list.html': '<li>1</li><nav><a href="list.html?p=2">»</a></nav>',
      '/list.html?p=2': '<div id="content"><nav><a href="list.html?p=3">»</a></nav></div>',
    });

    expect(getIds(items)).toStrictEqual([1]);
  });

  it('continues after a page on which nothing could be read', async () => {
    const { items, warnings } = await load({
      '/list.html': '<li>Eins</li><nav><a href="list.html?p=2">»</a></nav>',
      '/list.html?p=2': '<li>2</li>',
    });

    expect(items).toStrictEqual([{ id: 2 }]);
    expect(warnings).toHaveLength(1);
  });

  it.each([
    'https://other.example/list.html?p=2',
    '/delete.do?id=1&p=2',
    'list.html?p=1',
    'list.html?p=3',
    'list.html',
    'http://[',
    '',
  ])('stops with an error if the next page is "%s"', async (href) => {
    const pages = { '/list.html': `<li>1</li><nav><a href="${href}">»</a></nav>` };

    await expect(load(pages)).rejects.toThrow('Cannot find a valid link to page 2');
  });
});

describe('loadGroups', () => {
  function createGroupList(id: number, links: string): string {
    return `
      <div id="tab-pane-1"><div class="tab-page">
        <table class="table"><tr><th>Infos</th></tr><tr><td>
          <table class="profileTable"><tbody>
            <tr><td class="label">Titel:</td><td><a href="/groups/group.html?id=${id}">Gruppe</a></td></tr>
            <tr><td class="label">Gründer:</td><td>Anna</td></tr>
            <tr><td class="label">Gegründet am:</td><td>01.08.2026</td></tr>
          </tbody></table>
        </td></tr></table>
        <div class="pagesBar">
          <span class="pagesBarCount">Insgesamt<strong> 2</strong> Gruppe(n).</span>
          <span><strong>Seiten: </strong>${links}</span>
        </div>
      </div></div>`;
  }

  it('loads the groups of all pages', async () => {
    const loadPage = createLoadPage({
      '/groups/mygroups.html': createGroupList(
        5,
        '1 | <a href="mygroups.html?p=2">2</a> | <a href="mygroups.html?p=2">»</a>',
      ),
      '/groups/mygroups.html?p=2': createGroupList(17, '<a href="mygroups.html?p=1">1</a> | 2'),
    });

    expect(getIds(await loadGroups(FORUM_URL, loadPage))).toStrictEqual([5, 17]);
  });
});

describe('loadThreads', () => {
  const group = {
    id: 5,
    title: 'Gruppe',
    url: new URL('/groups/group.html?id=5', FORUM_URL),
    author: 'Anna',
    postedAt: '2026-08-01',
  };

  function createThreadList(id: number, links: string): string {
    return `
      <div id="content">
        <table class="sortable tableForums"><tbody><tr>
          <td>
            <h2 class="thread"><a href="titel-${id}-t.html">Titel</a></h2>
            <span class="small">von Anna am 18.08.2026 16:03</span>
          </td>
          <td>18.08.2026 16:03<br />von Anna <a href="t.${id}-titel.html#${id}">»</a></td>
        </tr></tbody></table>
        <form action="add_thread.html"><p><span>${links}</span><span><button>Neu</button></span></p></form>
      </div>`;
  }

  it('finds the thread list of the group and loads all its pages', async () => {
    const loadPage = createLoadPage({
      '/groups/group.html?id=5': '<a class="icon topics" href="/forum/f.10-gruppe.html">Themen</a>',
      '/forum/f.10-gruppe.html': createThreadList(
        1001,
        '1 | <a href="show_forum.html?id=10&amp;p=2">»</a>',
      ),
      '/forum/show_forum.html?id=10&p=2': createThreadList(
        980,
        '<a href="show_forum.html?id=10&amp;p=1">«</a> | 2',
      ),
    });

    expect(getIds(await loadThreads(group, loadPage))).toStrictEqual([1001, 980]);
  });

  it('recognises on the group page that the user is not logged in', async () => {
    const loadPage = createLoadPage({ '/groups/group.html?id=5': LOGIN_PAGE });

    await expect(loadThreads(group, loadPage)).rejects.toThrow(NotLoggedInError);
  });

  it('rejects a group page without thread list', async () => {
    const loadPage = createLoadPage({ '/groups/group.html?id=5': '<h1>Gruppe</h1>' });

    await expect(loadThreads(group, loadPage)).rejects.toThrow(UnexpectedPageError);
  });
});

describe('loadPosts', () => {
  const thread = {
    id: 1001,
    title: 'Titel',
    url: new URL('/forum/titel-1001-t.html', FORUM_URL),
    author: 'Anna',
    postedAt: '2026-08-18T16:03',
  };

  function createThreadPage(ids: number[], links: string, content = ''): string {
    const posts = ids.map<string>(
      (id) => `
        <div class="forum_postbody"><div class="forum_postbody_content">
          <h2><a href="titel-1001-t.html#${id}">Titel</a></h2>
          <span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span>
          <p>Weiter <a href="https://other.example">»</a></p>${content}
        </div></div>`,
    );

    return `<div id="content"><h1 class="left">Titel</h1>${posts.join('')}<div class="pagesBar">${links}</div></div>`;
  }

  it('loads the posts of all pages', async () => {
    const loadPage = createLoadPage({
      '/forum/titel-1001-t.html': createThreadPage(
        [1001, 1005],
        '1 | <a href="show_thread.html?id=1001&amp;p=2">»</a>',
      ),
      '/forum/show_thread.html?id=1001&p=2': createThreadPage(
        [1009],
        '<a href="show_thread.html?id=1001&amp;p=1">«</a> | 2',
      ),
    });

    expect(getIds(await loadPosts(thread, loadPage))).toStrictEqual([1001, 1005, 1009]);
  });

  it('keeps the posts if the last page disappears while loading', async () => {
    const loadPage = createLoadPage({
      '/forum/titel-1001-t.html': createThreadPage(
        [1001],
        '1 | <a href="show_thread.html?id=1001&amp;p=2">»</a>',
      ),
      '/forum/show_thread.html?id=1001&p=2': createThreadPage(
        [],
        '<a href="show_thread.html?id=1001&amp;p=3">»</a>',
      ),
    });

    expect(getIds(await loadPosts(thread, loadPage))).toStrictEqual([1001]);
  });

  it('rejects a thread without posts', async () => {
    const loadPage = createLoadPage({ '/forum/titel-1001-t.html': createThreadPage([], '') });

    await expect(loadPosts(thread, loadPage)).rejects.toThrow(UnexpectedPageError);
  });

  it('does not confuse a message with the end of the thread', async () => {
    const loadPage = createLoadPage({
      '/forum/titel-1001-t.html': createThreadPage(
        [1001],
        '<a href="show_thread.html?id=1001&amp;p=2">»</a>',
      ),
      '/forum/show_thread.html?id=1001&p=2': '<div id="content"><h1>Zu viele Zugriffe</h1></div>',
    });

    await expect(loadPosts(thread, loadPage)).rejects.toThrow(UnexpectedPageError);
  });

  it('finds the next page if a tag in the last post was not closed', async () => {
    const loadPage = createLoadPage({
      '/forum/titel-1001-t.html': createThreadPage(
        [1001],
        '<a href="show_thread.html?id=1001&amp;p=2">»</a>',
        '<div><div>',
      ),
      '/forum/show_thread.html?id=1001&p=2': createThreadPage([1005], ''),
    });

    expect(getIds(await loadPosts(thread, loadPage))).toStrictEqual([1001, 1005]);
  });

  it('ignores page links that are part of a post', async () => {
    const link = '<div class="pagesBar"><a href="/forum/delete_thread.do?id=1001">»</a></div>';
    const loadPage = createLoadPage({
      '/forum/titel-1001-t.html': createThreadPage(
        [1001],
        '1 | <a href="show_thread.html?id=1001&amp;p=2">»</a>',
        link,
      ),
      '/forum/show_thread.html?id=1001&p=2': createThreadPage([1005], '2', link),
    });

    expect(getIds(await loadPosts(thread, loadPage))).toStrictEqual([1001, 1005]);
  });

  it('returns the oldest post first, even if the forum shows the newest first', async () => {
    const loadPage = createLoadPage({
      '/forum/titel-1001-t.html': createThreadPage(
        [1009, 1005],
        '1 | <a href="show_thread.html?id=1001&amp;p=2">»</a>',
      ),
      '/forum/show_thread.html?id=1001&p=2': createThreadPage([1001], '2'),
    });

    expect(getIds(await loadPosts(thread, loadPage))).toStrictEqual([1001, 1005, 1009]);
  });
});
