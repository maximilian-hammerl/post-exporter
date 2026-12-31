import { readDocument } from 'docx/editor';
import { describe, expect, it } from 'vitest';
import { createDocx } from './docx';
import type { Post } from '../scraper/post';
import { LABELS } from './label';
import type { ContentOptions } from './option';

const OPTIONS: ContentOptions = {
  includeGroupAndThreadTitles: true,
  includeUsernames: false,
  includeDates: false,
  includeGroupAndThreadLinks: false,
  includeNumbersAbovePosts: true,
  imageHandling: 'downloadFromForum',
  showNewestPostsFirst: false,
};

const ITEM = {
  id: 1,
  title: 'Suppe',
  url: new URL('https://forum.example/forum/suppe-1-t.html'),
  author: 'Anna',
  postedAt: '2026-08-18T16:03',
};

const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8AAAAASUVORK5CYII=';

/** Creates the Word file of a thread, in which all posts are the same */
async function create(
  html: string,
  options: ContentOptions = OPTIONS,
  count: number = 1,
): Promise<ArrayBuffer> {
  const content = new DOMParser().parseFromString(html, 'text/html').body;
  const images = new Map<string, Blob>([
    [
      'https://forum.example/a.png',
      new Blob([Uint8Array.from<string>(atob(PNG), (character) => character.charCodeAt(0))]),
    ],
    ['https://forum.example/broken.webp', new Blob(['RIFF'])],
  ]);
  const items = Array.from<unknown, Post>({ length: count }, () => ({ ...ITEM, content }));
  const posts = { items, warnings: [] };
  const file = await createDocx(ITEM, ITEM, posts, options, LABELS.de, images);

  return file.arrayBuffer();
}

async function read(html: string): Promise<(string | undefined)[][]> {
  const { blocks } = await readDocument(await create(html));

  return blocks.map<(string | undefined)[]>((block) =>
    block.type === 'paragraph' ? [block.style, block.text] : ['table'],
  );
}

/** The names of files in a ZIP file, and a Word file is one, are not compressed */
async function countImages(html: string): Promise<number> {
  const names = new TextDecoder('latin1')
    .decode(await create(html))
    .match(/word\/media\/\w+\.png/g);

  return new Set<string>(names).size;
}

describe('createDocx', () => {
  it('contains titles, posts, lists and tables', async () => {
    expect(
      await read(
        '<h1>Null</h1><p>Eins <b>zwei</b></p><ol><li>Drei</li></ol><table><tr><td>Vier</td></tr></table>',
      ),
    ).toStrictEqual([
      ['Heading3', 'Suppe'],
      ['Title', 'Suppe'],
      ['Heading1', '(1/1)'],
      ['Heading2', 'Null'],
      [undefined, 'Eins zwei'],
      ['ListParagraph', 'Drei'],
      ['table'],
      [undefined, expect.stringContaining('Exportiert mit Post Exporter')],
    ]);
  });

  it('shows where a post ends, even without headings', async () => {
    const options = { ...OPTIONS, includeNumbersAbovePosts: false };
    const { blocks } = await readDocument(await create('Eins', options, 2));

    expect(blocks.slice(2, -1)).toStrictEqual([
      expect.objectContaining({ text: 'Eins' }),
      expect.objectContaining({ text: '' }),
      expect.objectContaining({ text: 'Eins' }),
    ]);
  });

  it('keeps the content of tables that are too wide for Word', async () => {
    const table =
      '<table><caption>Null</caption><tr><td colspan="64">Eins</td></tr><tr><td>Zwei</td></tr></table>';

    expect((await read(table)).slice(3, -1)).toStrictEqual([
      [undefined, 'Null'],
      [undefined, 'Eins'],
      [undefined, 'Zwei'],
    ]);
  });

  it('contains downloaded images, each only once, and images in the post itself', async () => {
    expect(await countImages('<img src="/a.png"><p><img src="/a.png"></p>')).toBe(1);
    expect(await countImages(`<img src="data:image/png;base64,${PNG}">`)).toBe(1);
  });

  it.each([
    ['<img src="https://a.example/b.png" alt="Topf">', '[Topf unter https://a.example/b.png]'],
    ['<img src="/broken.webp">', '[Bild unter https://forum.example/broken.webp]'],
    ['<img src="data:image/webp;base64,UklGRg==" alt="Topf">', '[Topf]'],
    ['Hallo <img src="/images/smilies/cry.gif">', 'Hallo [Smiley: cry]'],
  ])('replaces %s, which it cannot contain, by text', async (html, text) => {
    expect((await read(html)).at(-2)).toStrictEqual([undefined, text]);
    expect(await countImages(html)).toBe(0);
  });
});
