import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';
import {
  ForumTabError,
  ForumUnreachableError,
  ImagePermissionError,
  ImageServerError,
} from '../../core/connection/error';
import { TIMEOUT } from '../../core/connection/load';
import type { Page } from '../../core/scraper/page';
import { connect } from './connection';
import { answer } from './forum-tab';
import type { LoadRequest, LoadResponse } from './message';

const FORUM_URL = new URL('https://forum.example/forum/suppe-1-t.html');
const PAGE_URL = new URL('https://forum.example/groups/mygroups.html');
const YOOCO_IMAGE_URL = new URL('https://static2.yooco.de/a.png');

type SendMessage = (tabId: number, request: LoadRequest) => Promise<LoadResponse | undefined>;

const sendMessage = vi.fn<SendMessage>();
const hasPermission = vi.fn<() => Promise<boolean>>();
const fetchFile = vi.fn<(url: URL | string, options: RequestInit) => Promise<Partial<Response>>>();

function createResponse(content: Blob, status = 200, url = ''): Partial<Response> {
  return {
    ok: status < 300,
    status,
    url,
    headers: new Headers({ 'content-type': content.type }),
    blob: async () => content,
  };
}

beforeEach(() => {
  // Passes messages directly to the code of the forum tab
  sendMessage.mockImplementation((_, request) => answer(request));
  hasPermission.mockResolvedValue(true);
  vi.stubGlobal('fetch', fetchFile);
  Object.assign(browser.tabs, { sendMessage });
  Object.assign(browser, { permissions: { contains: hasPermission } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe('loadPage', () => {
  it('loads a page through the forum tab, without using the cache', async () => {
    const finalUrl = 'https://forum.example/groups/mygroups.html?p=1';
    const bytes = Uint8Array.from<string>('<p>Grüße</p>', (character) => character.charCodeAt(0));
    const content = new Blob([bytes], { type: 'text/html; charset=ISO-8859-1' });
    fetchFile.mockResolvedValue(createResponse(content, 200, finalUrl));

    const page = await connect(7, FORUM_URL).loadPage(PAGE_URL);

    expect(page.document.querySelector<HTMLParagraphElement>('p')?.textContent).toBe('Grüße');
    expect(page.url.href).toBe(finalUrl);
    expect(sendMessage).toHaveBeenCalledWith(7, { url: PAGE_URL.href });
    expect(fetchFile).toHaveBeenCalledWith(
      PAGE_URL.href,
      expect.objectContaining({
        cache: 'no-store',
        mode: 'same-origin',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it('reports errors of the server', async () => {
    fetchFile.mockResolvedValue(createResponse(new Blob(), 404));

    await expect(connect(7, FORUM_URL).loadPage(PAGE_URL)).rejects.toThrow('Status 404');
    expect(fetchFile).toHaveBeenCalledOnce();
  });

  it('reports files that are too large for a message', async () => {
    // As Base64, this would be exactly Chrome's limit of 64 MiB
    const content = new Blob();
    Object.defineProperty(content, 'size', { value: 48 * 1024 * 1024 });
    fetchFile.mockResolvedValue(createResponse(content));

    await expect(connect(7, FORUM_URL).loadPage(PAGE_URL)).rejects.toThrow('too large (48 MB)');
  });

  it('reports a closed forum tab', async () => {
    sendMessage.mockRejectedValueOnce(new Error('Receiving end does not exist'));
    sendMessage.mockResolvedValueOnce(undefined);

    await expect(connect(7, FORUM_URL).loadPage(PAGE_URL)).rejects.toThrow(ForumTabError);
    await expect(connect(7, FORUM_URL).loadPage(PAGE_URL)).rejects.toThrow(ForumTabError);
  });

  it('stops waiting for a frozen forum tab, and then sends no more requests', async () => {
    vi.useFakeTimers();
    sendMessage.mockReturnValue(new Promise<LoadResponse | undefined>(() => {}));
    const { loadPage } = connect(7, FORUM_URL);
    const onError = vi.fn<(error: unknown) => void>();
    const requests = Array.from({ length: 6 }, () => loadPage(PAGE_URL).catch<void>(onError));

    // The forum tab reaches its own limit first
    await vi.advanceTimersByTimeAsync(TIMEOUT + 1000);
    expect(onError).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(TIMEOUT);
    await Promise.all<void | Page>(requests);

    expect(onError).toHaveBeenCalledTimes(6);
    expect(onError).toHaveBeenLastCalledWith(expect.any(ForumTabError));
    expect(sendMessage).toHaveBeenCalledTimes(5);
  });

  it('sends no more requests after cancelling', async () => {
    const controller = new AbortController();
    const { loadPage, loadImage } = connect(7, FORUM_URL, controller.signal);
    controller.abort();

    await expect(loadPage(PAGE_URL)).rejects.toBe(controller.signal.reason);
    await expect(loadImage(YOOCO_IMAGE_URL)).rejects.toBe(controller.signal.reason);
    expect(sendMessage).not.toHaveBeenCalled();
    expect(fetchFile).not.toHaveBeenCalled();
  });

  it('continues after a page that cannot be loaded', async () => {
    const { loadPage } = connect(7, FORUM_URL);
    fetchFile.mockResolvedValueOnce(createResponse(new Blob(), 404));
    fetchFile.mockResolvedValueOnce(createResponse(new Blob(['Suppe']), 200, PAGE_URL.href));

    await expect(loadPage(PAGE_URL)).rejects.toThrow('Status 404');
    await expect(loadPage(PAGE_URL)).resolves.toBeDefined();
  });
});

describe('loadImage', () => {
  it('loads images of the forum through its tab', async () => {
    const bytes = [0, 127, 128, 255];
    fetchFile.mockResolvedValue(
      createResponse(
        new Blob([Uint8Array.from(bytes)], { type: 'image/png' }),
        200,
        'https://forum.example/a.png',
      ),
    );

    const image = await connect(7, FORUM_URL).loadImage(new URL('/a.png', FORUM_URL));

    expect(image.type).toBe('image/png');
    expect([...new Uint8Array(await image.arrayBuffer())]).toStrictEqual(bytes);
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('loads images of Yooco directly, without login', async () => {
    const content = new Blob(['PNG'], { type: 'image/png' });
    fetchFile.mockResolvedValue(createResponse(content));

    await expect(connect(7, FORUM_URL).loadImage(YOOCO_IMAGE_URL)).resolves.toBe(content);
    expect(sendMessage).not.toHaveBeenCalled();
    expect(hasPermission).toHaveBeenCalledWith({ origins: ['https://static2.yooco.de/*'] });
    expect(fetchFile).toHaveBeenCalledWith(
      YOOCO_IMAGE_URL,
      expect.objectContaining({ credentials: 'omit' }),
    );
  });

  it('reports a missing permission', async () => {
    hasPermission.mockResolvedValue(false);

    await expect(connect(7, FORUM_URL).loadImage(YOOCO_IMAGE_URL)).rejects.toThrow(
      ImagePermissionError,
    );
    expect(fetchFile).not.toHaveBeenCalled();
  });

  it.each([YOOCO_IMAGE_URL, new URL('https://a.example/a.png')])(
    'loads at most five files at the same time: %s',
    async (url) => {
      fetchFile.mockReturnValue(new Promise<Partial<Response>>(() => {}));
      const { loadImage } = connect(7, FORUM_URL);

      for (let number = 0; number < 10; number++) {
        void loadImage(url);
      }

      await vi.waitFor(() => expect(fetchFile).toHaveBeenCalledTimes(5));
    },
  );
});

describe('outages', () => {
  const offline = new TypeError('Failed to fetch');
  const page = createResponse(new Blob(['Suppe'], { type: 'text/html' }), 200, PAGE_URL.href);
  const image = createResponse(new Blob(['PNG'], { type: 'image/png' }));

  beforeEach(() => {
    vi.useFakeTimers();
  });

  it('waits until the forum can be reached again', async () => {
    fetchFile.mockResolvedValueOnce(createResponse(new Blob(), 503));
    fetchFile.mockRejectedValueOnce(offline);
    fetchFile.mockResolvedValue(page);
    const request = connect(7, FORUM_URL).loadPage(PAGE_URL);

    // Two attempts to reach the forum. The rest is for encoding the files
    await vi.advanceTimersByTimeAsync(13_000);

    expect((await request).document.body.textContent).toBe('Suppe');
  });

  it('only checks the forum once for several requests', async () => {
    const { loadImage } = connect(7, FORUM_URL);
    fetchFile.mockRejectedValueOnce(offline).mockRejectedValueOnce(offline);
    fetchFile.mockResolvedValue(image);
    sendMessage.mockResolvedValue({
      isLoaded: true,
      url: PAGE_URL.href,
      contentType: '',
      content: '',
    });
    const requests = [loadImage(YOOCO_IMAGE_URL), loadImage(YOOCO_IMAGE_URL)];

    await vi.advanceTimersByTimeAsync(2000);

    await expect(Promise.all<Promise<Blob>[]>(requests)).resolves.toHaveLength(2);
    expect(sendMessage).toHaveBeenCalledOnce();
  });

  it('gives up on a single file if the forum itself can be reached', async () => {
    const { loadImage, loadPage } = connect(7, FORUM_URL);
    fetchFile.mockImplementation(async (url) => {
      if (String(url) === YOOCO_IMAGE_URL.href) {
        throw offline;
      }

      return page;
    });
    const onError = vi.fn<(error: unknown) => void>();
    const request = loadImage(YOOCO_IMAGE_URL).catch<void>(onError);

    await vi.advanceTimersByTimeAsync(3000);
    await request;
    vi.useRealTimers();

    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: offline.message }));
    await expect(loadPage(PAGE_URL)).resolves.toBeDefined();
  });

  it('skips images of a server that has not worked for several minutes', async () => {
    const { loadImage } = connect(7, FORUM_URL);
    fetchFile.mockImplementation(async (url) => {
      if (String(url) === YOOCO_IMAGE_URL.href) {
        throw offline;
      }

      return page;
    });
    // Each is tried twice
    const requests = Promise.allSettled(
      Array.from({ length: 4 }, () => loadImage(YOOCO_IMAGE_URL)),
    );
    await vi.advanceTimersByTimeAsync(3000);
    await requests;

    await vi.advanceTimersByTimeAsync(5 * 60_000);
    fetchFile.mockClear();

    await expect(loadImage(YOOCO_IMAGE_URL)).rejects.toThrow(ImageServerError);
    expect(fetchFile).not.toHaveBeenCalled();
  });

  it('does not wait long for other websites, or let them hold up images of the forum', async () => {
    const url = new URL('https://a.example/a.png');
    const { loadImage } = connect(7, FORUM_URL);
    fetchFile.mockImplementation((address, { signal }) =>
      String(address) === url.href
        ? new Promise<Partial<Response>>((_, reject) => {
            signal!.addEventListener('abort', () => reject(signal!.reason as Error));
          })
        : Promise.resolve<Partial<Response>>(address === YOOCO_IMAGE_URL ? image : page),
    );
    const images = Promise.allSettled(Array.from({ length: 5 }, () => loadImage(url)));
    await vi.waitFor(() => expect(fetchFile).toHaveBeenCalledTimes(5));

    await expect(loadImage(YOOCO_IMAGE_URL)).resolves.toBeDefined();

    // Two attempts, with a short break
    await vi.advanceTimersByTimeAsync(23_000);

    expect(await images).toContainEqual({
      status: 'rejected',
      reason: expect.objectContaining({ message: 'No answer' }),
    });
  });

  it('reports that the forum cannot be reached, and then sends no more requests', async () => {
    const { loadImage, loadPage } = connect(7, FORUM_URL);
    fetchFile.mockRejectedValue(offline);
    const onError = vi.fn<(error: unknown) => void>();
    const request = loadPage(PAGE_URL).catch<void>(onError);

    await vi.advanceTimersByTimeAsync(42_000);
    await request;

    expect(onError).toHaveBeenCalledWith(expect.any(ForumUnreachableError));
    fetchFile.mockClear();
    await expect(loadPage(PAGE_URL)).rejects.toThrow(ForumUnreachableError);
    await expect(loadImage(YOOCO_IMAGE_URL)).rejects.toThrow(ForumUnreachableError);
    expect(fetchFile).not.toHaveBeenCalled();
  });

  it('notices if the forum tab is lost while waiting', async () => {
    fetchFile.mockRejectedValue(offline);
    const onError = vi.fn<(error: unknown) => void>();
    const request = connect(7, FORUM_URL).loadPage(PAGE_URL).catch<void>(onError);
    await vi.advanceTimersByTimeAsync(1000);
    sendMessage.mockRejectedValue(new Error('Receiving end does not exist'));

    await vi.advanceTimersByTimeAsync(1000);
    await request;

    expect(onError).toHaveBeenCalledWith(expect.any(ForumTabError));
  });

  it('stops waiting after cancelling', async () => {
    const controller = new AbortController();
    fetchFile.mockRejectedValue(offline);
    const onError = vi.fn<(error: unknown) => void>();
    const request = connect(7, FORUM_URL, controller.signal)
      .loadPage(PAGE_URL)
      .catch<void>(onError);
    await vi.advanceTimersByTimeAsync(1000);
    controller.abort();

    await vi.advanceTimersByTimeAsync(1000);
    await request;

    expect(onError).toHaveBeenCalledWith(controller.signal.reason);
    expect(fetchFile).toHaveBeenCalledOnce();
  });
});
