import { describe, expect, it } from 'vitest';
import threadPage from '../scraper/fixtures/thread.html?raw';
import type { Warning } from '../scraper/page';
import { parsePosts } from '../scraper/post';
import { createHtml } from './html';
import { LABELS } from './label';
import type { ContentOptions } from './option';

const GROUP = {
  id: 5,
  title: 'Beispiel <b>',
  url: new URL('https://forum.example/groups/group.html?id=5&a=1'),
  author: 'Anna </h2><script>',
  postedAt: '2026-08-01',
};

const THREAD = {
  id: 1001,
  title: 'Haus </title><script>alert()</script>',
  url: new URL('https://forum.example/forum/das_alte_haus-1001-t.html'),
  author: '',
  postedAt: '2026-08-18T16:03',
};

const EVERYTHING: ContentOptions = {
  group: { author: true, postedAt: true, url: true },
  thread: { author: true, postedAt: true, url: true },
  post: { number: true, author: true, postedAt: true },
  images: true,
  newestFirst: false,
};

const NOTHING: ContentOptions = {
  post: { number: false, author: false, postedAt: false },
  images: false,
  newestFirst: false,
};

function parse(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

/** Creates a file and opens it again */
function create(options: ContentOptions, warnings: Warning[] = []): Document {
  const { items } = parsePosts(parse(threadPage), THREAD.url);

  return parse(createHtml(GROUP, THREAD, { items, warnings }, options, LABELS.de));
}

function getTexts(page: Document, selector: string): string[] {
  return [...page.querySelectorAll(selector)].map((element) => element.textContent);
}

describe('createHtml', () => {
  it('shows titles and names as they are, without running code in them', () => {
    const page = create(EVERYTHING);

    expect(page.title).toBe(THREAD.title);
    expect(getTexts(page, 'body > h3, body > h2, body > p')).toEqual([
      GROUP.title,
      `Von ${GROUP.author} am 01.08.2026`,
      `URL: ${GROUP.url}`,
      THREAD.title,
      'Von Unbekannt am 18.08.2026 16:03',
      `URL: ${THREAD.url}`,
    ]);
    expect(page.querySelector('body > p > a')?.getAttribute('href')).toBe(GROUP.url.href);
    expect(page.querySelector('script')).toBeNull();
  });

  it('contains the posts with their formatting', () => {
    const page = create(EVERYTHING);

    expect(getTexts(page, '.post > h4')).toEqual([
      '(1/4) von Anna Beispiel am 18.08.2026 16:03',
      '(2/4) von Ben am Meer am 19.08.2026 09:15',
      '(3/4) von Anna Beispiel am 20.08.2026 20:30',
      '(4/4) von Ben am Meer am 21.08.2026 07:00',
    ]);
    expect(getTexts(page, '.post > .content em')).toEqual(['niemand']);
    expect(getTexts(page, '.quote')).toEqual(['Darin wohnte niemand.']);
    expect([...page.images].map((image) => image.getAttribute('src'))).toEqual([
      'http://static2.yooco.de/n/1/1/u/1/102/storage/Haus.jpg',
      'https://forum.example/images/gespenst.png',
    ]);
  });

  it('contains only the posts', () => {
    const page = create(NOTHING);

    expect(page.querySelectorAll('.post')).toHaveLength(4);
    expect(page.querySelector('h2, h3, h4, body > p, img')).toBeNull();
  });

  it('can start with the newest post, which keeps its number', () => {
    const post = { number: true, author: false, postedAt: false };

    expect(getTexts(create({ ...NOTHING, post, newestFirst: true }), 'h4')).toEqual([
      '(4/4)',
      '(3/4)',
      '(2/4)',
      '(1/4)',
    ]);
  });

  it('starts with a note if posts are missing', () => {
    const page = create(EVERYTHING, [{ reason: 'Test', excerpt: 'Test', pageUrl: THREAD.url }]);

    expect(page.body.firstElementChild?.textContent).toBe(
      'Hinweis: 1 Antwort konnte nicht gelesen werden',
    );
  });

  it('has styles that keep posts apart, fit images and show code boxes', () => {
    const styles = create(NOTHING).querySelector('style')?.textContent;

    expect(styles).toMatch(/\.post \{[^}]*border:/);
    expect(styles).toMatch(/\.content \{[^}]*overflow: auto hidden/);
    expect(styles).toMatch(/img \{[^}]*max-width: 100%[^}]*object-fit: contain/);
    expect(styles).toMatch(/\.code \{[^}]*monospace/);
  });

  it('declares special characters first and forbids code', () => {
    const [charset, policy] = create(NOTHING).head.children;

    expect(charset?.getAttribute('charset')).toBe('utf-8');
    expect(policy?.getAttribute('http-equiv')).toBe('Content-Security-Policy');
    expect(policy?.getAttribute('content')).toContain("script-src 'none'");
  });
});
