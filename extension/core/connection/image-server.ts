import { ImageServerError, TemporaryError } from './error';

export type ServerCheck = <Value>(url: URL, run: () => Promise<Value>) => Promise<Value>;

/** Both have to be reached, so that neither a short outage nor a few broken images are enough */
const MAX_FAILURES = 8;
const MAX_OUTAGE = 5 * 60_000;

/**
 * Creates a function that loads an image, unless its server has not worked for a while. Otherwise, every single image
 * would wait for the time limit.
 */
export function createServerCheck(): ServerCheck {
  const outages = new Map<string, { failures: number; since: number }>();

  return async (url, run) => {
    const outage = outages.get(url.origin);

    if (outage && outage.failures >= MAX_FAILURES && Date.now() - outage.since >= MAX_OUTAGE) {
      throw new ImageServerError(url);
    }

    try {
      const image = await run();
      outages.delete(url.origin);

      return image;
    } catch (error) {
      if (error instanceof TemporaryError) {
        const { failures, since } = outages.get(url.origin) ?? { failures: 0, since: Date.now() };
        outages.set(url.origin, { failures: failures + 1, since });
      } else {
        // The server answered, for example that the image does not exist
        outages.delete(url.origin);
      }

      throw error;
    }
  };
}
