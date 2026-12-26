import { describe, expect, it, vi } from 'vitest';
import { ForumTabError } from '../connection/error';
import { LABELS } from './label';
import type { ContentOptions, FileOptions } from './option';
import { createThreadFiles, type LoadImage } from './thread-file';

const ITEM = {
  id: 1,
  title: 'Suppe',
  url: new URL('https://forum.example/forum/suppe-1-t.html'),
  author: 'Anna',
  postedAt: '2026-08-18T16:03',
};

const OPTIONS: ContentOptions & FileOptions = {
  post: { number: true, author: true, postedAt: true },
  images: true,
  newestFirst: false,
  html: true,
  txt: true,
  saveImages: true,
  useImageFolder: true,
};

const loadPng: LoadImage = async () => new Blob(['PNG'], { type: 'image/png' });

/** Creates the files of a thread with one post */
function create(html: string, options: Partial<FileOptions & ContentOptions>, load = loadPng) {
  const content = new DOMParser().parseFromString(html, 'text/html').body;

  return createThreadFiles(
    { group: ITEM, thread: ITEM, path: 'A Gruppe/Suppe Beitrag' },
    { items: [{ ...ITEM, content }], warnings: [] },
    { ...OPTIONS, ...options },
    LABELS.de,
    load,
  );
}

function getPaths({ files }: { files: { path: string }[] }): string[] {
  return files.map(({ path }) => path);
}

describe('createThreadFiles', () => {
  const html = '<img src="/a.png" alt="Topf"><img src="/b.png"><img src="https://a.example/c.png">';

  it('creates HTML, TXT and images', async () => {
    const result = await create(html, {});

    expect(getPaths(result)).toEqual([
      'A Gruppe/Suppe Beitrag/001-001-Topf.png',
      'A Gruppe/Suppe Beitrag/001-002.png',
      'A Gruppe/Suppe Beitrag.html',
      'A Gruppe/Suppe Beitrag.txt',
    ]);
    expect(result.files[2]?.content).toContain('src="./Suppe%20Beitrag/001-001-Topf.png"');
    expect(result.files[2]?.content).toContain('src="https://a.example/c.png"');
    expect(result.files[3]?.content).toContain('[Topf unter https://forum.example/a.png]');
    expect(result.missingImages).toEqual([]);
  });

  it('can put images next to the file', async () => {
    const result = await create('<img src="/a.png">', { useImageFolder: false, txt: false });

    expect(getPaths(result)).toEqual([
      'A Gruppe/Suppe Beitrag-001-001.png',
      'A Gruppe/Suppe Beitrag.html',
    ]);
  });

  it.each([
    ['images', { images: false }],
    ['saving images', { saveImages: false }],
  ])('downloads nothing without %s', async (_, options) => {
    const load = vi.fn<LoadImage>(loadPng);
    const result = await create(html, { ...options, html: false }, load);

    expect(getPaths(result)).toEqual(['A Gruppe/Suppe Beitrag.txt']);
    expect(load).not.toHaveBeenCalled();
  });

  it('keeps the original address of images that cannot be saved, and says why', async () => {
    const answers: Record<string, Blob> = {
      '/b.png': new Blob(['<h1>'], { type: 'text/html' }),
      '/c.png': new Blob([], { type: 'image/png' }),
      '/d.png': new Blob(['GIF'], { type: 'image/gif' }),
    };
    const images = ['/a.png', '/b.png', '/c.png', '/d.png'].map((path) => `<img src="${path}">`);
    const result = await create(images.join(''), { txt: false }, async ({ pathname }) => {
      const answer = answers[pathname];

      if (!answer) {
        throw new Error('Not found');
      }

      return answer;
    });

    expect(getPaths(result)).toEqual([
      'A Gruppe/Suppe Beitrag/001-004.gif',
      'A Gruppe/Suppe Beitrag.html',
    ]);
    expect(result.files[1]?.content).toContain('src="https://forum.example/a.png"');
    expect(result.files[1]?.content).toContain('src="https://forum.example/c.png"');
    expect(result.missingImages.map(({ url, reason }) => [url.pathname, reason])).toEqual([
      ['/a.png', 'Not found'],
      ['/b.png', 'Files of the type "text/html" are not saved as images'],
      ['/c.png', 'The image is empty'],
    ]);
  });

  it('stops if the forum tab is lost, instead of leaving out the remaining images', async () => {
    const load: LoadImage = () => Promise.reject(new ForumTabError());

    await expect(create(html, {}, load)).rejects.toThrow(ForumTabError);
  });

  it('mentions in both formats that posts are missing', async () => {
    const warning = { reason: 'Test', excerpt: 'Test', pageUrl: ITEM.url };
    const { files } = await createThreadFiles(
      { group: ITEM, thread: ITEM, path: 'Suppe' },
      { items: [], warnings: [warning] },
      OPTIONS,
      LABELS.de,
      loadPng,
    );

    expect(files).toHaveLength(2);

    for (const { content } of files) {
      expect(content).toContain('Hinweis: 1 Antwort konnte nicht gelesen werden');
    }
  });
});
