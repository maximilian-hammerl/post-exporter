import { browser } from 'wxt/browser';
import type { ImageHandling } from '../core/exporter/option';

/** Which websites the browser has to allow for downloading images */
const ORIGINS: Partial<Record<ImageHandling, string>> = {
  downloadFromForum: 'https://*.yooco.de/*',
  downloadAll: 'https://*/*',
};

/** Every running export holds this lock, also those in other tabs */
const LOCK = 'image-access';

/**
 * Runs an export with access to the images it needs, and then gives the access back. If the user refuses it, the export
 * runs without.
 *
 * All tabs share the same access, so only the last running export gives it back.
 */
export async function withImageAccess<Value>(
  imageHandling: ImageHandling,
  run: () => Promise<Value>,
): Promise<Value> {
  const origin = ORIGINS[imageHandling];
  // Before anything else, because browsers only ask right after a click
  const request = origin ? browser.permissions.request({ origins: [origin] }) : undefined;

  try {
    // "shared" allows several exports to hold it at once
    return await navigator.locks.request<Promise<Value>>(LOCK, { mode: 'shared' }, async () => {
      await request;

      return run();
    });
  } finally {
    // Not available while another export still holds it
    await navigator.locks.request<Promise<void>>(LOCK, { ifAvailable: true }, async (lock) => {
      if (lock) {
        // Both, to also remove what is left from version 3.3.0 or a closed tab
        await browser.permissions.remove({ origins: Object.values<string>(ORIGINS) });
      }
    });
  }
}
