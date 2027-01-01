import pLimit, { type LimitFunction } from 'p-limit';
import { browser } from 'wxt/browser';
import { isFromForum } from '../exporter/image';
import type { LoadImage } from '../exporter/thread-file';
import { GROUPS_PATH } from '../scraper/group';
import type { LoadPage, Page } from '../scraper/page';
import { decodeHtml } from './decode';
import { ConnectionLostError, ForumTabError, ImagePermissionError, TemporaryError } from './error';
import { createServerCheck } from './image-server';
import { load, TIMEOUT } from './load';
import type { LoadRequest, LoadResponse } from './message';
import { createRetry } from './retry';

export type Connection = {
  loadPage: LoadPage;
  loadImage: LoadImage;
};

type File = {
  url: URL;
  contentType: string;
  bytes: Uint8Array<ArrayBuffer>;
};

/**
 * Few, to go easy on the forum and other websites. Browsers allow 6 per website, and all others would run out of time
 * while they wait.
 */
const MAX_REQUESTS = 5;

/**
 * To all other websites together. More, because old posts link to many websites that no longer exist, and each of their
 * images has to wait.
 */
const MAX_OTHER_REQUESTS = 10;

/** In milliseconds. How long to wait until another website starts to answer */
const OTHER_ANSWER_TIMEOUT = 10_000;

/**
 * Browsers can freeze tabs in the background, which also stops the time limit inside the forum tab. This one is longer,
 * so that it only ends requests that get no answer at all.
 */
const ANSWER_TIMEOUT = TIMEOUT + 30_000;

/**
 * Connects the extension's page to a forum. Short outages only cause a delay. Once the forum tab or the forum is lost, all
 * further requests fail. The user then has to start again.
 *
 * @param tabId Tab in which the script for the forum is running
 * @param forumUrl Any address of the forum, because only its domain is used
 * @param signal Stops all requests that are still waiting
 */
export function connect(tabId: number, forumUrl: URL, signal?: AbortSignal): Connection {
  const limit = pLimit(MAX_REQUESTS);
  // On their own, so that they do not hold up images of the forum
  const otherLimit = pLimit(MAX_OTHER_REQUESTS);
  const websiteLimits = new Map<string, LimitFunction>();
  // Every forum has the page with the groups
  const retry = createRetry(() => loadInTab(tabId, new URL(GROUPS_PATH, forumUrl)), signal);
  const checkServer = createServerCheck();
  let lostError: ConnectionLostError | undefined;

  function request<Value>(run: () => Promise<Value>, queue: LimitFunction = limit): Promise<Value> {
    return queue<[], Value>(async () => {
      signal?.throwIfAborted();

      // Otherwise, every waiting request would have to find out on its own
      if (lostError) {
        throw lostError;
      }

      try {
        return await retry<Value>(run);
      } catch (error) {
        if (error instanceof ConnectionLostError) {
          lostError = error;
        }

        throw error;
      }
    });
  }

  return {
    loadPage: (url) =>
      request<Page>(async () => {
        const file = await loadInTab(tabId, url);
        const html = decodeHtml(file.bytes, file.contentType);

        // Does not run scripts or load images
        return { document: new DOMParser().parseFromString(html, 'text/html'), url: file.url };
      }),
    loadImage: (url): Promise<Blob> => {
      if (!isFromForum(url, forumUrl)) {
        const websiteLimit = websiteLimits.get(url.origin) ?? pLimit(MAX_REQUESTS);
        websiteLimits.set(url.origin, websiteLimit);

        return websiteLimit<[], Blob>(() =>
          request<Blob>(() => loadDirectly(url, OTHER_ANSWER_TIMEOUT), otherLimit),
        );
      }

      return request<Blob>(() =>
        checkServer<Blob>(url, async () => {
          if (url.origin !== forumUrl.origin) {
            return loadDirectly(url);
          }

          const { bytes, contentType } = await loadInTab(tabId, url);

          return new Blob([bytes], { type: contentType });
        }),
      );
    },
  };
}

async function loadInTab(tabId: number, url: URL): Promise<File> {
  const request: LoadRequest = { url: url.href };
  let response: LoadResponse | undefined;

  try {
    response = await withTimeout<LoadResponse | undefined>(
      browser.tabs.sendMessage<LoadRequest, LoadResponse | undefined>(tabId, request),
    );
  } catch (error) {
    throw new ForumTabError({ cause: error });
  }

  if (!response) {
    throw new ForumTabError();
  }

  if (!response.isLoaded) {
    throw response.isTemporary ? new TemporaryError(response.reason) : new Error(response.reason);
  }

  return {
    url: new URL(response.url),
    contentType: response.contentType,
    bytes: Uint8Array.fromBase64(response.content),
  };
}

/** Fails if the forum tab does not answer in time */
async function withTimeout<Value>(answer: Promise<Value>): Promise<Value> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('No answer from the forum tab')), ANSWER_TIMEOUT);
  });

  try {
    return await Promise.race<Value>([answer, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Loads an image from Yooco's servers or another website, which do not allow access from the forum tab */
async function loadDirectly(url: URL, answerTimeout?: number): Promise<Blob> {
  // Without permission, the browser would only report that loading failed
  if (!(await browser.permissions.contains({ origins: [`${url.origin}/*`] }))) {
    throw new ImagePermissionError(url);
  }

  const { content } = await load(url, { credentials: 'omit' }, answerTimeout);

  return content;
}
