import { describe, expect, it } from 'vitest';
import type { Post } from '../scraper/post';
import { createHtml } from './html';
import { findImageExtension, findImages, findImageUrl } from './image';
import { LABELS } from './label';

const THREAD_URL = new URL('https://forum.example/forum/suppe-1-t.html');

function createPost(html: string): Post {
  const content = new DOMParser().parseFromString(html, 'text/html').body;

  return { id: 1, author: 'Anna', postedAt: '2026-08-18T16:03', content };
}

/** Finds the name of an image from its description */
function getName(description: string): string | undefined {
  const post = createPost('<img src="/a.png">');
  post.content.querySelector<HTMLImageElement>('img')?.setAttribute('alt', description);

  return findImages([post], THREAD_URL, 'Suppe', true)[0]?.path.replace('Suppe/', '');
}

describe('findImages', () => {
  const posts = [
    createPost('<p>Eins</p>'),
    createPost(
      '<img src="/a.png" alt="Topf"><p><b><img src="http://static2.yooco.de/b.jpg"></b></p>',
    ),
    createPost('<img src="https://a.example/c.png"><img src="/d.png">'),
  ];

  it('puts images into a folder that is named like the thread', () => {
    const images = findImages(posts, THREAD_URL, 'A Gruppe/Suppe #1 Thema', true);

    expect(images.map<string[]>(({ url, path, source }) => [url.href, path, source])).toStrictEqual(
      [
        [
          'https://forum.example/a.png',
          'A Gruppe/Suppe #1 Thema/002-001-Topf',
          './Suppe%20%231%20Thema/002-001-Topf',
        ],
        [
          'https://static2.yooco.de/b.jpg',
          'A Gruppe/Suppe #1 Thema/002-002',
          './Suppe%20%231%20Thema/002-002',
        ],
        [
          'https://a.example/c.png',
          'A Gruppe/Suppe #1 Thema/003-001',
          './Suppe%20%231%20Thema/003-001',
        ],
        [
          'https://forum.example/d.png',
          'A Gruppe/Suppe #1 Thema/003-002',
          './Suppe%20%231%20Thema/003-002',
        ],
      ],
    );
  });

  it('can put images next to the file of the thread', () => {
    const [image] = findImages(posts, THREAD_URL, 'A Gruppe-Suppe Thema', false);

    expect(image?.path).toBe('A Gruppe-Suppe Thema-002-001-Topf');
    expect(image?.source).toBe('./A%20Gruppe-Suppe%20Thema-002-001-Topf');
  });

  it('returns images that appear several times only once', () => {
    const repeated = [
      createPost('<img src="/a.png"><img src="https://forum.example/a.png">'),
      createPost('<img src="/a.png#b"><img src="/a.png?b">'),
    ];

    expect(
      findImages(repeated, THREAD_URL, 'Suppe', true).map<string>(({ path }) => path),
    ).toStrictEqual(['Suppe/001-001', 'Suppe/002-002']);
  });

  it.each([
    ['Topf.jpg', '001-001-Topf'],
    ['Topf.JPEG', '001-001-Topf'],
    ['Version 1.5', '001-001-Version 1.5'],
    ['../Wer/Was?', '001-001-Wer Was'],
    ['.png', '001-001'],
    [' ', '001-001'],
    ['a'.repeat(50), `001-001-${'a'.repeat(30)}`],
  ])('creates from the description "%s" the name "%s"', (description, name) => {
    expect(getName(description)).toBe(name);
  });

  it('creates paths that lead from the HTML file to the images', () => {
    const [image] = findImages(posts, THREAD_URL, 'A Gruppe/100% Suppe? #1', true);
    const item = { id: 1, title: 'Suppe', url: THREAD_URL, author: 'Anna', postedAt: '2026-08-18' };
    const html = createHtml(
      item,
      item,
      { items: posts, warnings: [] },
      {
        includeGroupAndThreadTitles: true,
        includeUsernames: true,
        includeDates: true,
        includeGroupAndThreadLinks: true,
        includeNumbersAbovePosts: true,
        imageHandling: 'downloadFromForum',
        showNewestPostsFirst: true,
      },
      LABELS.de,
      new Map<string, string>([[image!.url.href, `${image!.source}.png`]]),
    );
    const source = new DOMParser()
      .parseFromString(html, 'text/html')
      .querySelector<Element>('img[alt="Topf"]')
      ?.getAttribute('src');
    const { pathname, hash, search } = new URL(source!, 'file:///C:/A%20Gruppe/file.html');

    expect(decodeURIComponent(pathname)).toBe(`/C:/${image!.path}.png`);
    expect(hash + search).toBe('');
  });
});

describe('findImageUrl', () => {
  it.each([
    ['/a.png', 'https://forum.example/a.png'],
    ['a.png', 'https://forum.example/forum/a.png'],
    ['http://forum.example/a.png', 'https://forum.example/a.png'],
    ['http://static.yooco.de/a.png', 'https://static.yooco.de/a.png'],
    ['//static.yooco.de/a.png', 'https://static.yooco.de/a.png'],
    ['http://a.example/a.png', 'https://a.example/a.png'],
    ['https://a.example/a.html', 'https://a.example/a.html'],
    ['data:image/png;base64,AAAA', undefined],
    ['file:///a.png', undefined],
    ['/logout.do', undefined],
    ['/logout%2Edo?a.png', undefined],
    ['/logout.DO;id=1', undefined],
    ['http://static.yooco.de/forum/a-1-t.html', undefined],
    ['/a.document.png', 'https://forum.example/a.document.png'],
    ['/image?id=5', 'https://forum.example/image?id=5'],
    ['https://', undefined],
    ['', undefined],
  ])('finds from "%s" the address %s', (source, address) => {
    const image = document.createElement<'img'>('img');
    image.setAttribute('src', source);

    expect(findImageUrl(image, THREAD_URL)?.href).toBe(address);
  });
});

describe('findImageExtension', () => {
  it.each([
    ['image/jpeg', 'jpg'],
    ['image/jpg', 'jpg'],
    ['image/vnd.microsoft.icon', 'ico'],
    ['image/x-icon', 'ico'],
    ['IMAGE/PNG; charset=utf-8', 'png'],
    ['image/svg+xml', undefined],
    ['text/html', undefined],
    ['', undefined],
  ])('finds for "%s" the extension %s', (contentType, extension) => {
    expect(findImageExtension(contentType)).toBe(extension);
  });
});
