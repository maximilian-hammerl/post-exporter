import { describe, expect, it } from 'vitest';
import threadPage from './fixtures/thread.html?raw';
import { parsePosts } from './post';

const PAGE_URL = new URL('https://forum.example/forum/das_alte_haus-1001-t.html');

const READABLE =
  '<h2><a href="t.html#2">Titel</a></h2><span class="forum_postbody_small">von Ben am 19.08.2026 09:15</span>';

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

function createPost(content: string): string {
  return `<div class="forum_postbody"><div class="forum_postbody_content">${content}</div></div>`;
}

describe('parsePosts', () => {
  const { items: posts, warnings } = parsePosts(parse(threadPage), PAGE_URL);

  it('reads the page without warnings', () => {
    expect(warnings).toEqual([]);
  });

  it('reads ID, author and date of every post', () => {
    expect(posts.map(({ id, author, postedAt }) => ({ id, author, postedAt }))).toEqual([
      { id: 1001, author: 'Anna Beispiel', postedAt: '2026-08-18T16:03' },
      { id: 1005, author: 'Ben am Meer', postedAt: '2026-08-19T09:15' },
      { id: 1009, author: 'Anna Beispiel', postedAt: '2026-08-20T20:30' },
      { id: 1012, author: 'Ben am Meer', postedAt: '2026-08-21T07:00' },
    ]);
  });

  it('keeps the formatting', () => {
    expect(posts[0]?.content.innerHTML.trim()).toBe(
      '<p>Es war einmal ein altes Haus.</p><p>Darin wohnte <em>niemand</em>.</p>',
    );
  });

  it('removes the signature, including parts that follow it', () => {
    expect(posts[1]?.content.innerHTML.trim()).toBe(
      '<p><img src="http://static2.yooco.de/n/1/1/u/1/102/storage/Haus.jpg" alt="Haus.jpg"></p>',
    );
  });

  it('keeps text and images directly in the post', () => {
    expect(posts[2]?.content.innerHTML.trim()).toBe(
      '<div class="quote">Darin wohnte niemand.</div>Doch, ein Gespenst!<br><img src="/images/gespenst.png" alt=""><p>Und was nun?</p>',
    );
  });

  it('reads a post that only consists of a signature as empty', () => {
    expect(posts[3]?.content.innerHTML.trim()).toBe('');
  });

  it('does not change the page', () => {
    const page = parse(threadPage);
    const before = page.body.innerHTML;
    parsePosts(page, PAGE_URL);

    expect(page.body.innerHTML).toBe(before);
  });

  it.each([
    [
      'heading',
      '<span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span><p>Text</p>',
    ],
    ['author', '<h2><a href="t.html#1">Titel</a></h2><p>Text</p>'],
  ])('skips a post without %s and warns', (_, content) => {
    const page = parse(createPost(content) + createPost(READABLE));
    const result = parsePosts(page, PAGE_URL);

    expect(result.items.map(({ id }) => id)).toEqual([2]);
    expect(result.warnings).toEqual([
      {
        reason: 'Cannot read a post without heading or author',
        excerpt: expect.stringContaining('Text'),
        pageUrl: PAGE_URL,
      },
    ]);
  });

  it('skips a post without ID and warns', () => {
    const content =
      '<h2>Titel</h2><span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span>';

    const {
      items,
      warnings: [warning],
    } = parsePosts(parse(createPost(content)), PAGE_URL);

    expect(items).toEqual([]);
    expect(warning?.reason).toContain('Cannot read the ID');
  });

  it('reads a post without author name', () => {
    const content =
      '<h2><a href="t.html#1">Titel</a></h2><span class="forum_postbody_small">von  am 18.08.2026 16:03</span>Text';
    const { items, warnings } = parsePosts(parse(createPost(content)), PAGE_URL);

    expect(items).toMatchObject([{ id: 1, author: '', postedAt: '2026-08-18T16:03' }]);
    expect(warnings).toEqual([]);
  });

  it('removes a signature that is inside a tag that was not closed', () => {
    const content = `${READABLE}<p>Eins</p><b>Zwei<p class="signature">Grüße</p><p>Ben</p>`;
    const { items } = parsePosts(parse(createPost(content)), PAGE_URL);

    expect(items[0]?.content.innerHTML).toBe('<p>Eins</p><b>Zwei</b>');
  });

  it.each([
    ['in a quote', '<div class="quote">Hallo<p class="signature">Anna</p></div>Danke!', ''],
    ['before the real one', '<p class="signature">Anna</p>Danke!', '<p class="signature">Ben</p>'],
  ])('keeps text after a copied signature %s', (_, content, signature) => {
    const { items } = parsePosts(parse(createPost(READABLE + content + signature)), PAGE_URL);

    expect(items[0]?.content.innerHTML).toBe(content);
  });

  it('does not read a copied post as a real one, but keeps it as text', () => {
    const copy = createPost(
      '<h2><a href="t.html#1">Titel</a></h2><span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span>Falsch<p class="signature">Anna</p>',
    );
    const page = parse(createPost(`${READABLE}Vorher${copy}Nachher<p class="signature">Ben</p>`));
    const { items, warnings } = parsePosts(page, PAGE_URL);

    expect(items.map(({ id }) => id)).toEqual([2]);
    expect(items[0]?.content.innerHTML).toBe(`Vorher${copy}Nachher`);
    expect(warnings).toEqual([
      {
        reason: 'Cannot tell if a post inside another post is real',
        excerpt: 'Titelvon Anna am 18.08.2026 16:03FalschAnna',
        pageUrl: PAGE_URL,
      },
    ]);
  });
});
