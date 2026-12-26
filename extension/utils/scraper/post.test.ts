import { describe, expect, it } from 'vitest';
import threadPage from './fixtures/thread.html?raw';
import { UnexpectedPageError } from './error';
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

  it('rejects a page without posts', () => {
    expect(() => parsePosts(parse('<h1>Titel</h1>'), PAGE_URL)).toThrow(UnexpectedPageError);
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
});
