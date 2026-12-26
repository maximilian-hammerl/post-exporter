import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browser } from 'wxt/browser';
import { connect } from './connection';
import { ForumTabError, ImagePermissionError } from './error';
import { answer } from './forum-tab';
import { TIMEOUT } from './load';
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
    const content = new Blob(['<p>Grüße 😀</p>'], { type: 'text/html; charset=utf-8' });
    fetchFile.mockResolvedValue(createResponse(content, 200, finalUrl));

    const page = await connect(7, FORUM_URL).loadPage(PAGE_URL);

    expect(page.document.querySelector('p')?.textContent).toBe('Grüße 😀');
    expect(page.url.href).toBe(finalUrl);
    expect(sendMessage).toHaveBeenCalledWith(7, { type: 'load', url: PAGE_URL.href });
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
    fetchFile.mockResolvedValue(createResponse(new Blob(), 503));

    await expect(connect(7, FORUM_URL).loadPage(PAGE_URL)).rejects.toThrow('status 503');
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
    sendMessage.mockReturnValue(new Promise(() => {}));
    const { loadPage } = connect(7, FORUM_URL);
    const onError = vi.fn<(error: unknown) => void>();
    const requests = Array.from({ length: 6 }, () => loadPage(PAGE_URL).catch(onError));

    // The forum tab reaches its own limit first
    await vi.advanceTimersByTimeAsync(TIMEOUT + 1000);
    expect(onError).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(TIMEOUT);
    await Promise.all(requests);

    expect(onError).toHaveBeenCalledTimes(6);
    expect(onError).toHaveBeenLastCalledWith(expect.any(ForumTabError));
    expect(sendMessage).toHaveBeenCalledTimes(4);
  });

  it('continues after a page that cannot be loaded', async () => {
    const { loadPage } = connect(7, FORUM_URL);
    fetchFile.mockResolvedValueOnce(createResponse(new Blob(), 503));
    fetchFile.mockResolvedValueOnce(createResponse(new Blob(['Suppe']), 200, PAGE_URL.href));

    await expect(loadPage(PAGE_URL)).rejects.toThrow('status 503');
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
    expect([...new Uint8Array(await image.arrayBuffer())]).toEqual(bytes);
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

  it('loads at most four files at the same time', async () => {
    fetchFile.mockReturnValue(new Promise(() => {}));
    const { loadImage } = connect(7, FORUM_URL);

    for (let number = 0; number < 10; number++) {
      void loadImage(YOOCO_IMAGE_URL);
    }

    await vi.waitFor(() => expect(fetchFile).toHaveBeenCalledTimes(4));
  });
});
