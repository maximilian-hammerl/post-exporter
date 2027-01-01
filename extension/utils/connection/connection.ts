import { browser } from 'wxt/browser';
import {
  type Connection,
  createConnection,
  type ForumFile,
} from '../../core/connection/connection';
import { ForumTabError, ImagePermissionError, TemporaryError } from '../../core/connection/error';
import { TIMEOUT } from '../../core/connection/load';
import type { LoadRequest, LoadResponse } from './message';

/**
 * Browsers can freeze tabs in the background, which also stops the time limit inside the forum tab. This one is longer,
 * so that it only ends requests that get no answer at all.
 */
const ANSWER_TIMEOUT = TIMEOUT + 30_000;

/**
 * Connects the extension's page to a forum. Once the forum tab or the forum is lost, all further requests fail.
 *
 * @param tabId Tab in which the script for the forum is running
 * @param forumUrl Any address of the forum, because only its domain is used
 * @param signal Stops all requests that are still waiting
 */
export function connect(tabId: number, forumUrl: URL, signal?: AbortSignal): Connection {
  return createConnection(
    { loadFromForum: (url) => loadInTab(tabId, url), checkPermission },
    forumUrl,
    signal,
  );
}

async function loadInTab(tabId: number, url: URL): Promise<ForumFile> {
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

/** Images of Yooco's servers and other websites cannot be loaded in the forum tab, so the extension needs access */
async function checkPermission(url: URL): Promise<void> {
  // Without permission, the browser would only report that loading failed
  if (!(await browser.permissions.contains({ origins: [`${url.origin}/*`] }))) {
    throw new ImagePermissionError(url);
  }
}
