import { getErrorMessage } from '../error-message';
import { TemporaryError } from './error';

/** In milliseconds. Long enough for large images with a slow connection */
export const TIMEOUT = 120_000;

type LoadedFile = {
  /** Address after redirects */
  url: string;
  contentType: string;
  content: Blob;
};

/**
 * Loads a file. Fails if the server reports an error or takes too long.
 *
 * @param answerTimeout How long to wait until the server starts to answer. The download itself can take longer
 */
export async function load(
  url: URL | string,
  options: RequestInit,
  answerTimeout: number = TIMEOUT,
): Promise<LoadedFile> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('No answer')), answerTimeout);
  let response: Response;
  let content: Blob;

  try {
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT)]);
    response = await fetch(url, { ...options, signal });
    clearTimeout(timer);
    content = await response.blob();
  } catch (error) {
    throw new TemporaryError(getErrorMessage(error));
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const message = `Status ${response.status}`;
    // The server is overloaded or has a problem. Others, such as 404, would not change
    const isTemporary = response.status === 429 || response.status >= 500;

    throw isTemporary ? new TemporaryError(message) : new Error(message);
  }

  return {
    url: response.url,
    contentType: response.headers.get('content-type') ?? '',
    content,
  };
}
