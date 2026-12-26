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

/** Loads a file. Fails if the server reports an error or takes too long */
export async function load(url: URL | string, options: RequestInit): Promise<LoadedFile> {
  let response: Response;
  let content: Blob;

  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) });
    content = await response.blob();
  } catch (error) {
    throw new TemporaryError(getErrorMessage(error));
  }

  if (!response.ok) {
    const message = `The server answered with status ${response.status}`;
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
