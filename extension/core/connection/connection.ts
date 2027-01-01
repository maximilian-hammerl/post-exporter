import pLimit, { type LimitFunction } from 'p-limit';
import { isFromForum } from '../exporter/image';
import type { LoadImage } from '../exporter/thread-file';
import { GROUPS_PATH } from '../scraper/group';
import type { LoadPage, Page } from '../scraper/page';
import { decodeHtml } from './decode';
import { ConnectionLostError } from './error';
import { createServerCheck } from './image-server';
import { load } from './load';
import { createRetry } from './retry';

export type Connection = {
  loadPage: LoadPage;
  loadImage: LoadImage;
};

export type ForumFile = {
  /** Address after redirects */
  url: URL;
  contentType: string;
  bytes: Uint8Array<ArrayBuffer>;
};

/** What depends on where the program runs */
export type Access = {
  /**
   * Loads a page or image of the forum with the login of the user. Must not use a cache, and must not follow redirects to
   * other websites, because they could receive the login.
   */
  loadFromForum: (url: URL) => Promise<ForumFile>;
  /** Fails if the program is not allowed to load images from this website */
  checkPermission: (url: URL) => Promise<void>;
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
 * Connects to a forum. Short outages only cause a delay. Once the connection is lost, all further requests fail. The user
 * then has to start again.
 *
 * @param forumUrl Any address of the forum, because only its domain is used
 * @param signal Stops all requests that are still waiting
 */
export function createConnection(
  { loadFromForum, checkPermission }: Access,
  forumUrl: URL,
  signal?: AbortSignal,
): Connection {
  const limit = pLimit(MAX_REQUESTS);
  // On their own, so that they do not hold up images of the forum
  const otherLimit = pLimit(MAX_OTHER_REQUESTS);
  const websiteLimits = new Map<string, LimitFunction>();
  // Every forum has the page with the groups
  const retry = createRetry(() => loadFromForum(new URL(GROUPS_PATH, forumUrl)), signal);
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

  /** Loads an image from Yooco's servers or another website, without the login of the user */
  async function loadDirectly(url: URL, answerTimeout?: number): Promise<Blob> {
    await checkPermission(url);
    const { content } = await load(url, { credentials: 'omit' }, answerTimeout);

    return content;
  }

  return {
    loadPage: (url) =>
      request<Page>(async () => {
        const file = await loadFromForum(url);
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

          const { bytes, contentType } = await loadFromForum(url);

          return new Blob([bytes], { type: contentType });
        }),
      );
    },
  };
}
