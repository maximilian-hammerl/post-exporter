import { describe, expect, it } from 'vitest';
import threadPage from './fixtures/thread.html?raw';
import { parsePosts } from './posts';

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

function createPost(content: string): string {
  return `<div class="forum_postbody"><div class="forum_postbody_content">${content}</div></div>`;
}

describe('parsePosts', () => {
  const posts = parsePosts(parse(threadPage));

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
    parsePosts(page);

    expect(page.body.innerHTML).toBe(before);
  });

  it('returns nothing for a page without posts', () => {
    expect(parsePosts(parse('<h1>Login</h1>'))).toEqual([]);
  });

  it.each([
    [
      'heading',
      '<span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span><p>Text</p>',
    ],
    ['author', '<h2><a href="t.html#1">Titel</a></h2><p>Text</p>'],
  ])('rejects a post without %s', (_, content) => {
    expect(() => parsePosts(parse(createPost(content)))).toThrow('without heading or author');
  });

  it('rejects a post without ID', () => {
    const content =
      '<h2>Titel</h2><span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span>';

    expect(() => parsePosts(parse(createPost(content)))).toThrow('Cannot read the ID');
  });
});
