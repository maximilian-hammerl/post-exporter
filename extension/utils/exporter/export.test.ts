import { describe, expect, it, vi } from 'vitest';
import { ForumTabError, ForumUnreachableError } from '../connection/error';
import { NotLoggedInError } from '../scraper/error';
import type { Group } from '../scraper/group';
import type { Page } from '../scraper/page';
import type { Thread } from '../scraper/thread';
import { type ExportResult, exportThreads, type Progress } from './export';
import { LABELS } from './label';
import type { ExportOptions } from './option';
import type { Selection } from './path';
import type { ExportFile } from './zip';

// jsdom cannot create ZIP files. This contains the paths of the files instead
vi.mock('./zip', () => ({
  createZip: async (files: AsyncIterable<ExportFile>): Promise<Blob> => {
    const paths: string[] = [];

    for await (const { path } of files) {
      paths.push(path);
    }

    return new Blob([paths.join('\n')]);
  },
}));

const FORUM_URL = 'https://forum.example';

const OPTIONS: ExportOptions = {
  post: { number: true, author: true, postedAt: true },
  images: true,
  newestFirst: false,
  html: false,
  docx: false,
  txt: true,
  saveImages: true,
  useImageFolder: true,
  useGroupFolders: true,
};

function createItem(id: number, title: string): Group & Thread {
  const url = new URL(`/forum/x-${id}-t.html`, FORUM_URL);

  return { id, title, url, author: 'Anna', postedAt: '2026-08-18T16:03' };
}

const SELECTIONS: Selection[] = [
  { group: createItem(1, 'Kochen'), threads: [createItem(11, 'Suppe'), createItem(12, 'Brot')] },
  { group: createItem(2, 'Backen'), threads: [createItem(21, 'Torte')] },
];

function createPost(content: string): string {
  return `<div class="forum_postbody"><div class="forum_postbody_content"><h2><a href="#5">Re</a></h2><span class="forum_postbody_small">von Anna am 18.08.2026 16:03</span>${content}</div></div>`;
}

/** The first of two pages */
const FIRST_PAGE = `${createPost('Hallo').replace('#5', '#4')}<div class="pagesBar"><a href="/forum/show_thread.html?p=2">»</a></div>`;

/** Exports three threads. The given pages or errors replace the content of single threads */
async function run(
  pages: Record<number, string | Error> = {},
  controller: AbortController = new AbortController(),
  onProgress: (progress: Progress) => void = () => {},
  options: Partial<ExportOptions> = {},
): Promise<ExportResult & { loaded: number[] }> {
  const loaded: number[] = [];
  const result = await exportThreads(
    SELECTIONS,
    [],
    { ...OPTIONS, ...options },
    LABELS.de,
    {
      loadPage: async (url) => {
        const id = Number(/-(\d+)-t/.exec(url.pathname)?.[1]);
        const page = pages[id] ?? createPost('Hallo');
        loaded.push(id);

        if (page instanceof Error) {
          throw page;
        }

        return { document: new DOMParser().parseFromString(page, 'text/html'), url };
      },
      loadImage: () => Promise.reject<Blob>(new Error('Not found')),
    },
    onProgress,
    controller.signal,
  );

  return { ...result, loaded };
}

async function getPaths(zip: Blob | undefined): Promise<string[]> {
  return zip ? (await zip.text()).split('\n') : [];
}

describe('exportThreads', () => {
  it('exports all threads and reports the progress', async () => {
    const progress: Progress[] = [];
    const result = await run({}, undefined, (value) => progress.push(value));

    expect(await getPaths(result.zip)).toEqual([
      'Kochen Gruppe/Suppe Thema.txt',
      'Kochen Gruppe/Brot Thema.txt',
      'Backen Gruppe/Torte Thema.txt',
    ]);
    expect(result).toMatchObject({ exportedCount: 3, failed: [], incomplete: [] });
    expect(result.stop).toBeUndefined();
    expect(
      progress.map<(string | number | undefined)[]>(({ finished, total, current, page }) => [
        finished,
        total,
        current?.title,
        page,
      ]),
    ).toEqual([
      [0, 3, 'Suppe', 1],
      [1, 3, 'Brot', 1],
      [2, 3, 'Torte', 1],
      [3, 3, undefined, undefined],
    ]);
  });

  it('reports every page of a thread', async () => {
    const pages: unknown[] = [];
    await run({ 11: FIRST_PAGE }, undefined, ({ current, page }) =>
      pages.push([current?.title, page]),
    );

    expect(pages.slice(0, 3)).toEqual([
      ['Suppe', 1],
      ['Suppe', 2],
      ['Brot', 1],
    ]);
  });

  it('can put all files into one folder', async () => {
    const { zip } = await run({}, undefined, undefined, { useGroupFolders: false });

    expect((await getPaths(zip))[0]).toBe('Kochen Gruppe-Suppe Thema.txt');
  });

  it('continues after a thread that fails', async () => {
    const { zip, exportedCount, failed } = await run({ 11: new Error('Broken') });

    expect(await getPaths(zip)).toEqual([
      'Kochen Gruppe/Brot Thema.txt',
      'Backen Gruppe/Torte Thema.txt',
      'Unvollständig.txt',
    ]);
    expect(exportedCount).toBe(2);
    expect(
      failed.map<string[]>(({ group, thread, reason }) => [group.title, thread.title, reason]),
    ).toEqual([['Kochen', 'Suppe', 'Broken']]);
  });

  it('lists threads with unreadable posts or missing images', async () => {
    const unreadable =
      '<div class="forum_postbody"><div class="forum_postbody_content">X</div></div>';
    const { exportedCount, incomplete } = await run({
      11: createPost('Hallo') + unreadable,
      21: createPost('<img src="/a.png">'),
    });

    expect(exportedCount).toBe(3);
    expect(
      incomplete.map<(string | number | string[])[]>(({ thread, warnings, missingImages }) => [
        thread.title,
        warnings.length,
        missingImages.map<string>(({ reason }) => reason),
      ]),
    ).toEqual([
      ['Suppe', 1, []],
      ['Torte', 0, ['Not found']],
    ]);
  });

  it.each([
    ['the forum tab is lost', new ForumTabError()],
    ['the forum cannot be reached', new ForumUnreachableError()],
    ['the user is logged out', new NotLoggedInError(new URL(FORUM_URL))],
  ])('stops if %s, but keeps finished threads', async (_, error) => {
    const { zip, exportedCount, failed, stop, loaded } = await run({ 12: error });

    expect(await getPaths(zip)).toEqual(['Kochen Gruppe/Suppe Thema.txt', 'Unvollständig.txt']);
    expect(exportedCount).toBe(1);
    expect(failed).toEqual([]);
    expect(stop?.error).toBe(error);
    expect(stop?.threads.map<string>(({ thread }) => thread.title)).toEqual(['Brot', 'Torte']);
    expect(loaded).toEqual([11, 12]);
  });

  it('lists what could not be selected', async () => {
    const { zip, incomplete } = await exportThreads(
      SELECTIONS,
      [{ excerpt: 'Kuchen', url: new URL(FORUM_URL), reason: 'Ohne Autor' }],
      OPTIONS,
      LABELS.de,
      {
        loadPage: async (url) => ({
          document: new DOMParser().parseFromString(createPost('Hallo'), 'text/html'),
          url,
        }),
        loadImage: () => Promise.reject<Blob>(new Error('Not found')),
      },
      () => {},
      new AbortController().signal,
    );

    expect(incomplete).toEqual([]);
    expect(await getPaths(zip)).toContain('Unvollständig.txt');
  });

  it('creates no ZIP file if no thread was exported', async () => {
    const error = new Error('Broken');
    const { zip, failed } = await run({ 11: error, 12: error, 21: error });

    expect(zip).toBeUndefined();
    expect(failed).toHaveLength(3);
  });

  it('can be cancelled, and then loads nothing more', async () => {
    const reason = new Error('Cancelled');
    const controller = new AbortController();
    const onProgress = vi.fn<(progress: Progress) => void>(({ finished }) => {
      if (finished === 1) {
        controller.abort(reason);
      }
    });

    await expect(run({ 12: FIRST_PAGE }, controller, onProgress)).rejects.toBe(reason);
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    expect(onProgress).toHaveBeenCalledTimes(2);
  });

  it('reports no more progress if a request fails because of cancelling', async () => {
    const controller = new AbortController();
    const onProgress = vi.fn<(progress: Progress) => void>();
    const loadPage = async (): Promise<never> => {
      controller.abort();
      throw new Error('Failed');
    };
    const promise = exportThreads(
      SELECTIONS,
      [],
      OPTIONS,
      LABELS.de,
      { loadPage, loadImage: loadPage },
      onProgress,
      controller.signal,
    );

    await expect(promise).rejects.toBe(controller.signal.reason);
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    expect(onProgress).toHaveBeenCalledOnce();
  });

  it('does not wait for running requests when it is cancelled', async () => {
    const controller = new AbortController();
    const promise = exportThreads(
      SELECTIONS,
      [],
      OPTIONS,
      LABELS.de,
      { loadPage: () => new Promise<Page>(() => {}), loadImage: () => new Promise<Blob>(() => {}) },
      () => {},
      controller.signal,
    );
    controller.abort();

    await expect(promise).rejects.toBe(controller.signal.reason);
  });
});
