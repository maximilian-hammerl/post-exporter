import { describe, expect, it, vi } from 'vitest';
import { ForumTabError } from '../connection/error';
import { LABELS } from './label';
import type { ContentOptions, FileOptions, ImageHandling } from './option';
import { createThreadFiles, type LoadImage, type ThreadFiles } from './thread-file';

const ITEM = {
  id: 1,
  title: 'Suppe',
  url: new URL('https://forum.example/forum/suppe-1-t.html'),
  author: 'Anna',
  postedAt: '2026-08-18T16:03',
};

const OPTIONS: ContentOptions & FileOptions = {
  includeGroupAndThreadTitles: true,
  includeUsernames: true,
  includeDates: true,
  includeGroupAndThreadLinks: true,
  includeNumbersAbovePosts: true,
  imageHandling: 'downloadFromForum',
  showNewestPostsFirst: false,
  createHtmlFiles: true,
  createDocxFiles: false,
  createTxtFiles: true,
  useImageFolder: true,
};

const loadPng: LoadImage = async () => new Blob(['PNG'], { type: 'image/png' });

/** Creates the files of a thread with one post */
function create(
  html: string,
  options: Partial<FileOptions & ContentOptions>,
  load: LoadImage = loadPng,
): Promise<ThreadFiles> {
  const content = new DOMParser().parseFromString(html, 'text/html').body;

  return createThreadFiles(
    { group: ITEM, thread: ITEM, path: 'A Gruppe/Suppe Thema' },
    { items: [{ ...ITEM, content }], warnings: [] },
    { ...OPTIONS, ...options },
    LABELS.de,
    load,
  );
}

function getPaths({ files }: { files: { path: string }[] }): string[] {
  return files.map<string>(({ path }) => path);
}

describe('createThreadFiles', () => {
  const html = '<img src="/a.png" alt="Topf"><img src="/b.png"><img src="https://a.example/c.png">';

  it('creates HTML, TXT and images', async () => {
    const result = await create(html, {});

    expect(getPaths(result)).toStrictEqual([
      'A Gruppe/Suppe Thema/001-001-Topf.png',
      'A Gruppe/Suppe Thema/001-002.png',
      'A Gruppe/Suppe Thema.html',
      'A Gruppe/Suppe Thema.txt',
    ]);
    expect(result.files[2]?.content).toContain('src="./Suppe%20Thema/001-001-Topf.png"');
    expect(result.files[2]?.content).toContain('src="https://a.example/c.png"');
    expect(result.files[3]?.content).toContain('[Topf unter https://forum.example/a.png]');
    expect(result.missingImages).toStrictEqual([]);
  });

  it('can put images next to the file', async () => {
    const result = await create('<img src="/a.png">', {
      useImageFolder: false,
      createTxtFiles: false,
    });

    expect(getPaths(result)).toStrictEqual([
      'A Gruppe/Suppe Thema-001-001.png',
      'A Gruppe/Suppe Thema.html',
    ]);
  });

  it('creates Word files and images', async () => {
    const result = await create(html, {
      createHtmlFiles: false,
      createDocxFiles: true,
      createTxtFiles: false,
    });

    expect(getPaths(result)).toStrictEqual([
      'A Gruppe/Suppe Thema/001-001-Topf.png',
      'A Gruppe/Suppe Thema/001-002.png',
      'A Gruppe/Suppe Thema.docx',
    ]);
  });

  it.each<ImageHandling>(['leaveOut', 'link'])(
    'downloads nothing for %s',
    async (imageHandling) => {
      const load = vi.fn<LoadImage>(loadPng);
      const result = await create(html, { imageHandling, createHtmlFiles: false }, load);

      expect(getPaths(result)).toStrictEqual(['A Gruppe/Suppe Thema.txt']);
      expect(load).not.toHaveBeenCalled();
    },
  );

  it.each<[ImageHandling, string[]]>([
    ['downloadFromForum', ['forum.example', 'static.yooco.de']],
    ['downloadAll', ['forum.example', 'static.yooco.de', 'notyooco.de', 'yooco.de.a.example']],
  ])('downloads for %s the images of %j', async (imageHandling, hosts) => {
    const load = vi.fn<LoadImage>(loadPng);
    const images = ['forum.example', 'static.yooco.de', 'notyooco.de', 'yooco.de.a.example']
      .map<string>((host) => `<img src="https://${host}/a.png">`)
      .join('');
    await create(images, { imageHandling }, load);

    expect(load.mock.calls.map<string>(([{ hostname }]) => hostname)).toStrictEqual(hosts);
  });

  it('keeps the original address of images that cannot be saved, and says why', async () => {
    const answers: Record<string, Blob> = {
      '/b.png': new Blob(['<h1>'], { type: 'text/html' }),
      '/c.png': new Blob([], { type: 'image/png' }),
      '/d.png': new Blob(['GIF'], { type: 'image/gif' }),
    };
    const images = ['/a.png', '/b.png', '/c.png', '/d.png'].map<string>(
      (path) => `<img src="${path}">`,
    );
    const result = await create(
      images.join(''),
      { createTxtFiles: false },
      async ({ pathname }) => {
        const answer = answers[pathname];

        if (!answer) {
          throw new Error('Not found');
        }

        return answer;
      },
    );

    expect(getPaths(result)).toStrictEqual([
      'A Gruppe/Suppe Thema/001-004.gif',
      'A Gruppe/Suppe Thema.html',
    ]);
    expect(result.files[1]?.content).toContain('src="https://forum.example/a.png"');
    expect(result.files[1]?.content).toContain('src="https://forum.example/c.png"');
    expect(
      result.missingImages.map<string[]>(({ url, reason }) => [url.pathname, reason]),
    ).toStrictEqual([
      ['/a.png', 'Not found'],
      ['/b.png', 'Die Datei ist kein Bild, sondern „text/html“'],
      ['/c.png', 'Das Bild ist leer'],
    ]);
  });

  it('stops if the forum tab is lost, instead of leaving out the remaining images', async () => {
    const load: LoadImage = () => Promise.reject<Blob>(new ForumTabError());

    await expect(create(html, {}, load)).rejects.toThrow(ForumTabError);
  });
});
