import { ConnectionLostError, ForumUnreachableError, TemporaryError } from './error';

export type Retry = <Value>(run: () => Promise<Value>) => Promise<Value>;

/** In milliseconds. How long to wait before each attempt to reach the forum */
const DELAYS = [2000, 10_000, 30_000];

/**
 * Creates a function that repeats a request once after a temporary error, as soon as the forum can be reached again.
 *
 * If the forum can be reached, but the request still fails, only that file has a problem. If the forum stays unreachable,
 * the request fails with a `ForumUnreachableError`, because all others would fail as well.
 *
 * @param checkForum Loads any page of the forum
 * @param signal Stops waiting for the forum
 */
export function createRetry(checkForum: () => Promise<unknown>, signal?: AbortSignal): Retry {
  // Several requests usually fail at the same time, and wait together
  let recovery: Promise<void> | undefined;

  async function waitForForum(): Promise<void> {
    for (const delay of DELAYS) {
      await new Promise<void>((resolve) => {
        setTimeout(resolve, delay);
      });
      signal?.throwIfAborted();

      if (await isReachable(checkForum)) {
        return;
      }
    }

    throw new ForumUnreachableError();
  }

  return async (run) => {
    try {
      return await run();
    } catch (error) {
      if (!(error instanceof TemporaryError)) {
        throw error;
      }

      recovery ??= waitForForum().finally(() => {
        recovery = undefined;
      });
      await recovery;

      return run();
    }
  };
}

async function isReachable(checkForum: () => Promise<unknown>): Promise<boolean> {
  try {
    await checkForum();

    return true;
  } catch (error) {
    if (error instanceof ConnectionLostError) {
      throw error;
    }

    // Other errors are answers of the forum, for example that the page does not exist
    return !(error instanceof TemporaryError);
  }
}
