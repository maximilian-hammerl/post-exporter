import { browser } from 'wxt/browser';
import type { LoadImage } from '../exporter/thread-file';
import type { LoadPage } from '../scraper/page';
import { decodeHtml } from './decode';
import { ForumTabError, ImagePermissionError } from './error';
import { createLimit } from './limit';
import { load, TIMEOUT } from './load';
import type { LoadRequest, LoadResponse } from './message';

export type Connection = {
  loadPage: LoadPage;
  loadImage: LoadImage;
};

type File = {
  url: URL;
  contentType: string;
  bytes: Uint8Array<ArrayBuffer>;
};

/** Few, to go easy on the forum */
const MAX_REQUESTS = 4;

/**
 * Browsers can freeze tabs in the background, which also stops the time limit inside the forum tab. This one is longer,
 * so that it only ends requests that get no answer at all.
 */
const ANSWER_TIMEOUT = TIMEOUT + 30_000;

/**
 * Connects the extension's page to a forum. Once the forum tab is lost, all further requests to it fail. The user then has
 * to click the icon again.
 *
 * @param tabId Tab in which the script for the forum is running
 * @param forumUrl Any address of the forum, because only its domain is used
 */
export function connect(tabId: number, forumUrl: URL): Connection {
  const limit = createLimit(MAX_REQUESTS);
  let lostError: ForumTabError | undefined;

  async function loadFromForum(url: URL): Promise<File> {
    // Otherwise, every waiting request would have to reach the time limit as well
    if (lostError) {
      throw lostError;
    }

    try {
      return await loadInTab(tabId, url);
    } catch (error) {
      if (error instanceof ForumTabError) {
        lostError = error;
      }

      throw error;
    }
  }

  return {
    loadPage: (url) =>
      limit(async () => {
        const file = await loadFromForum(url);
        const html = decodeHtml(file.bytes, file.contentType);

        // Does not run scripts or load images
        return { document: new DOMParser().parseFromString(html, 'text/html'), url: file.url };
      }),
    loadImage: (url) =>
      limit(async () => {
        if (url.origin !== forumUrl.origin) {
          return loadDirectly(url);
        }

        const { bytes, contentType } = await loadFromForum(url);

        return new Blob([bytes], { type: contentType });
      }),
  };
}

async function loadInTab(tabId: number, url: URL): Promise<File> {
  const request: LoadRequest = { type: 'load', url: url.href };
  let response: LoadResponse | undefined;

  try {
    response = await withTimeout(browser.tabs.sendMessage(tabId, request));
  } catch (error) {
    throw new ForumTabError({ cause: error });
  }

  if (!response) {
    throw new ForumTabError();
  }

  if (!response.isLoaded) {
    throw new Error(response.reason);
  }

  return {
    url: new URL(response.url),
    contentType: response.contentType,
    bytes: Uint8Array.from(atob(response.content), (character) => character.charCodeAt(0)),
  };
}

/** Fails if the forum tab does not answer in time */
async function withTimeout<Value>(answer: Promise<Value>): Promise<Value> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('No answer from the forum tab')), ANSWER_TIMEOUT);
  });

  try {
    return await Promise.race([answer, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Loads an image from Yooco's servers, which do not allow access from the forum tab */
async function loadDirectly(url: URL): Promise<Blob> {
  // Without permission, the browser would only report that loading failed
  if (!(await browser.permissions.contains({ origins: [`${url.origin}/*`] }))) {
    throw new ImagePermissionError(url);
  }

  const response = await load(url, { credentials: 'omit' });

  return response.blob();
}
